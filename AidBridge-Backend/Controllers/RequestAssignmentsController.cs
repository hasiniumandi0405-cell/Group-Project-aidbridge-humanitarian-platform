
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Authorization;
using Microsoft.EntityFrameworkCore;
using AidBridge.API.Data;
using AidBridge.API.Models;
using AidBridge.API.DTOs;
using System.Security.Claims;
using System.Data;

namespace AidBridge.API.Controllers
{
    [Authorize]
    [ApiController]
    [Route("api/request-assignments")]
    public class RequestAssignmentsController : ControllerBase
    {
        private readonly AidBridgeDbContext _context;

        public RequestAssignmentsController(AidBridgeDbContext context)
        {
            _context = context;
        }

        // POST: api/request-assignments/volunteers
        [HttpPost("volunteers")]
        [Authorize(Roles = "Admin,Coordinator")]
        public async Task<IActionResult> AssignVolunteer(
            [FromBody] AssignVolunteerDto dto)
        {
            await using var transaction =
                await _context.Database.BeginTransactionAsync(
                    IsolationLevel.Serializable);

            var request = await _context.Requests.FindAsync(dto.RequestId);
            if (request == null)
                return NotFound("Request not found.");

            if (!CanAssign(request.Status))
                return BadRequest("Only approved or dispatched requests can receive assignments.");

            var volunteer = await _context.Volunteers
                .FirstOrDefaultAsync(v => v.Id == dto.VolunteerId);

            if (volunteer == null)
                return NotFound("Volunteer not found.");

            if (string.Equals(
                volunteer.Availability,
                "Unavailable",
                StringComparison.OrdinalIgnoreCase))
            {
                return BadRequest("Volunteer is unavailable.");
            }

            bool alreadyAssigned =
                await _context.RequestVolunteerAssignments.AnyAsync(a =>
                    a.RequestId == dto.RequestId &&
                    a.VolunteerId == dto.VolunteerId &&
                    a.Status == "Assigned");

            if (alreadyAssigned)
                return Conflict("This volunteer is already assigned to this request.");

            var assignment = new RequestVolunteerAssignment
            {
                Id = $"RVA-{Guid.NewGuid():N}",
                RequestId = request.Id,
                VolunteerId = volunteer.Id,
                AssignedAt = DateTime.UtcNow,
                AssignedBy = GetActor(dto.AssignedBy),
                Status = "Assigned"
            };

            volunteer.AssignedTasks += 1;
            volunteer.Availability = "On Shift";

            _context.RequestVolunteerAssignments.Add(assignment);

            await _context.SaveChangesAsync();
            await transaction.CommitAsync();

            return Ok(new
            {
                message = "Volunteer assigned successfully.",
                assignment,
                volunteer
            });
        }

        // POST: api/request-assignments/resources
        [HttpPost("resources")]
        [Authorize(Roles = "Admin,Coordinator")]
        public async Task<IActionResult> AllocateResource(
            [FromBody] AllocateRequestResourceDto dto)
        {
            if (dto.Quantity <= 0)
                return BadRequest("Quantity must be greater than zero.");

            await using var transaction =
                await _context.Database.BeginTransactionAsync(
                    IsolationLevel.Serializable);

            var request = await _context.Requests.FindAsync(dto.RequestId);
            if (request == null)
                return NotFound("Request not found.");

            if (!CanAssign(request.Status))
                return BadRequest("Only approved or dispatched requests can receive allocations.");

            var resourceExists = await _context.Resources
                .AnyAsync(r => r.Id == dto.ResourceId);

            if (!resourceExists)
                return NotFound("Resource not found.");

            var updatedRows = await _context.Resources
                .Where(r =>
                    r.Id == dto.ResourceId &&
                    r.AvailableQuantity >= dto.Quantity)
                .ExecuteUpdateAsync(setters =>
                    setters.SetProperty(
                        r => r.AvailableQuantity,
                        r => r.AvailableQuantity - dto.Quantity));

            if (updatedRows == 0)
                return BadRequest("Insufficient available stock.");

            var allocation = new RequestResourceAllocation
            {
                Id = $"RRA-{Guid.NewGuid():N}",
                RequestId = request.Id,
                ResourceId = dto.ResourceId,
                Quantity = dto.Quantity,
                AllocatedAt = DateTime.UtcNow,
                AllocatedBy = GetActor(dto.AllocatedBy),
                Notes = dto.Notes?.Trim() ?? string.Empty
            };

            _context.RequestResourceAllocations.Add(allocation);

            _context.InventoryLogs.Add(new InventoryLog
            {
                ItemName = $"Allocated {dto.ResourceId} to {request.Id}",
                Quantity = dto.Quantity,
                LoggedAt = DateTime.UtcNow
            });

            await _context.SaveChangesAsync();

            var updatedResource = await _context.Resources
                .AsNoTracking()
                .FirstAsync(r => r.Id == dto.ResourceId);

            await transaction.CommitAsync();

            return Ok(new
            {
                message = "Resource allocated successfully.",
                allocation,
                resource = updatedResource
            });
        }

        // POST: api/request-assignments/shelters
        [HttpPost("shelters")]
        [Authorize(Roles = "Admin,Coordinator")]
        public async Task<IActionResult> AssignShelter(
            [FromBody] AssignRequestShelterDto dto)
        {
            if (dto.PeopleCount <= 0)
                return BadRequest("People count must be greater than zero.");

            await using var transaction =
                await _context.Database.BeginTransactionAsync(
                    IsolationLevel.Serializable);

            var request = await _context.Requests.FindAsync(dto.RequestId);
            if (request == null)
                return NotFound("Request not found.");

            if (!CanAssign(request.Status))
                return BadRequest("Only approved or dispatched requests can receive assignments.");

            if (dto.PeopleCount > request.PeopleCount)
                return BadRequest("Assigned people cannot exceed the request people count.");

            var shelter = await _context.Shelters
                .FirstOrDefaultAsync(s => s.Id == dto.ShelterId);

            if (shelter == null)
                return NotFound("Shelter not found.");

            int alreadyAssignedPeople = await _context.RequestShelterAssignments
                .Where(a => a.RequestId == request.Id)
                .SumAsync(a => (int?)a.PeopleCount) ?? 0;

            if (alreadyAssignedPeople + dto.PeopleCount > request.PeopleCount)
                return BadRequest("The request's people count has already been fully assigned.");

            int availableSpaces = shelter.TotalCapacity - shelter.Occupied;

            if (dto.PeopleCount > availableSpaces)
                return BadRequest("Shelter capacity exceeded.");

            shelter.Occupied += dto.PeopleCount;
            shelter.Status = GetShelterStatus(
                shelter.Occupied,
                shelter.TotalCapacity);

            var assignment = new RequestShelterAssignment
            {
                Id = $"RSA-{Guid.NewGuid():N}",
                RequestId = request.Id,
                ShelterId = shelter.Id,
                PeopleCount = dto.PeopleCount,
                AssignedAt = DateTime.UtcNow,
                AssignedBy = GetActor(dto.AssignedBy)
            };

            _context.RequestShelterAssignments.Add(assignment);

            await _context.SaveChangesAsync();
            await transaction.CommitAsync();

            return Ok(new
            {
                message = "Shelter assigned successfully.",
                assignment,
                shelter
            });
        }

        private static bool CanAssign(string status)
        {
            return string.Equals(
                       status,
                       "Approved",
                       StringComparison.OrdinalIgnoreCase)
                   ||
                   string.Equals(
                       status,
                       "Dispatched",
                       StringComparison.OrdinalIgnoreCase);
        }

        private string GetActor(string fallback)
        {
            return User.FindFirst(ClaimTypes.Email)?.Value
                ?? User.FindFirst("email")?.Value
                ?? User.Identity?.Name
                ?? (string.IsNullOrWhiteSpace(fallback)
                    ? "Authorized Staff"
                    : fallback.Trim());
        }

        private static string GetShelterStatus(
            int occupied,
            int totalCapacity)
        {
            if (occupied >= totalCapacity)
                return "Full";

            double occupancyRate = (double)occupied / totalCapacity;

            if (occupancyRate >= 0.85)
                return "Near Capacity";

            return "Active";
        }
    }
}
