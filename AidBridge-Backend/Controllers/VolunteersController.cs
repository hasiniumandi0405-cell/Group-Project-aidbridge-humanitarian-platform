
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Authorization;
using Microsoft.EntityFrameworkCore;
using AidBridge.API.Data;
using AidBridge.API.Models;

namespace AidBridge.API.Controllers
{
    [Authorize]
    [ApiController]
    [Route("api/volunteers")]
    public class VolunteersController : ControllerBase
    {
        private readonly AidBridgeDbContext _context;

        public VolunteersController(AidBridgeDbContext context)
        {
            _context = context;
        }

        // GET: api/volunteers
        [HttpGet]
        public async Task<IActionResult> GetAll()
        {
            var volunteers = await _context.Volunteers
                .AsNoTracking()
                .OrderBy(v => v.Name)
                .ToListAsync();

            return Ok(volunteers);
        }
        // GET: api/volunteers/search
        [HttpGet("search")]
        public async Task<IActionResult> Search(
            [FromQuery] string? availability,
            [FromQuery] string? skill)
        {
            var query = _context.Volunteers
                .AsNoTracking()
                .AsQueryable();

            if (!string.IsNullOrWhiteSpace(availability))
            {
                query = query.Where(v =>
                    v.Availability == availability);
            }

            if (!string.IsNullOrWhiteSpace(skill))
            {
                query = query.Where(v =>
                    v.SkillsJson.Contains(skill));
            }

            var volunteers = await query
                .OrderBy(v => v.Name)
                .ToListAsync();

            return Ok(volunteers);
        }
        // GET: api/volunteers/{id}
        [HttpGet("{id}")]
        public async Task<IActionResult> GetById(string id)
        {
            var volunteer = await _context.Volunteers
                .AsNoTracking()
                .FirstOrDefaultAsync(v => v.Id == id);

            if (volunteer == null)
                return NotFound();

            return Ok(volunteer);
        }

        // POST: api/volunteers
        [HttpPost]
        [Authorize(Roles = "Admin,Coordinator")]
        public async Task<IActionResult> Create(
            [FromBody] Volunteer volunteer)
        {
            if (string.IsNullOrWhiteSpace(volunteer.Name))
                return BadRequest("Volunteer name is required.");

            if (volunteer.AssignedTasks < 0)
                return BadRequest("Assigned tasks cannot be negative.");

            if (string.IsNullOrWhiteSpace(volunteer.Id))
            {
                var existingIds = await _context.Volunteers
                    .AsNoTracking()
                    .Select(v => v.Id)
                    .ToListAsync();

                int maxNumber = existingIds
                    .Select(id =>
                    {
                        if (id.StartsWith("VOL-", StringComparison.OrdinalIgnoreCase) &&
                            int.TryParse(id.Substring(4), out int number))
                        {
                            return number;
                        }

                        return 0;
                    })
                    .DefaultIfEmpty(0)
                    .Max();

                volunteer.Id = $"VOL-{maxNumber + 1:D3}";
            }
            else
            {
                volunteer.Id = volunteer.Id.Trim();
            }

            volunteer.Name = volunteer.Name.Trim();
            volunteer.Email = volunteer.Email?.Trim() ?? string.Empty;
            volunteer.Phone = volunteer.Phone?.Trim() ?? string.Empty;
            volunteer.SkillsJson = string.IsNullOrWhiteSpace(volunteer.SkillsJson)
                ? "[]"
                : volunteer.SkillsJson;

            volunteer.Availability = string.IsNullOrWhiteSpace(
                volunteer.Availability)
                ? "Available Now"
                : volunteer.Availability.Trim();

            if (await _context.Volunteers.AnyAsync(
                v => v.Id == volunteer.Id))
            {
                return Conflict("Volunteer ID already exists.");
            }

            if (!string.IsNullOrWhiteSpace(volunteer.Email) &&
                await _context.Volunteers.AnyAsync(
                    v => v.Email == volunteer.Email))
            {
                return Conflict("Volunteer email already exists.");
            }

            _context.Volunteers.Add(volunteer);

            await _context.SaveChangesAsync();

            return CreatedAtAction(
                nameof(GetById),
                new { id = volunteer.Id },
                volunteer);
        }

        // PUT: api/volunteers/{id}
        [HttpPut("{id}")]
        [Authorize(Roles = "Admin,Coordinator")]
        public async Task<IActionResult> Update(
            string id,
            [FromBody] Volunteer updatedVolunteer)
        {
            var volunteer = await _context.Volunteers.FindAsync(id);

            if (volunteer == null)
                return NotFound();

            if (string.IsNullOrWhiteSpace(updatedVolunteer.Name))
                return BadRequest("Volunteer name is required.");

            if (updatedVolunteer.AssignedTasks < 0)
                return BadRequest("Assigned tasks cannot be negative.");

            var email = updatedVolunteer.Email?.Trim() ?? string.Empty;

            if (!string.IsNullOrWhiteSpace(email) &&
                await _context.Volunteers.AnyAsync(
                    v => v.Id != id && v.Email == email))
            {
                return Conflict("Volunteer email already exists.");
            }

            volunteer.Name = updatedVolunteer.Name.Trim();
            volunteer.Email = email;
            volunteer.Phone = updatedVolunteer.Phone?.Trim() ?? string.Empty;

            volunteer.SkillsJson = string.IsNullOrWhiteSpace(
                updatedVolunteer.SkillsJson)
                ? "[]"
                : updatedVolunteer.SkillsJson;

            volunteer.Availability = string.IsNullOrWhiteSpace(
                updatedVolunteer.Availability)
                ? "Available Now"
                : updatedVolunteer.Availability.Trim();

            volunteer.AssignedTasks = updatedVolunteer.AssignedTasks;

            await _context.SaveChangesAsync();

            return Ok(volunteer);
        }

        // PATCH: api/volunteers/{id}/assign
        [HttpPatch("{id}/assign")]
        [Authorize(Roles = "Admin,Coordinator")]
        public async Task<IActionResult> AssignTask(string id)
        {
            var volunteer = await _context.Volunteers.FindAsync(id);

            if (volunteer == null)
                return NotFound();

            if (string.Equals(
                volunteer.Availability,
                "Unavailable",
                StringComparison.OrdinalIgnoreCase))
            {
                return BadRequest("Volunteer is unavailable.");
            }

            volunteer.AssignedTasks += 1;
            volunteer.Availability = "On Shift";

            await _context.SaveChangesAsync();

            return Ok(volunteer);
        }

        // PATCH: api/volunteers/{id}/availability
        [HttpPatch("{id}/availability")]
        [Authorize(Roles = "Admin,Coordinator")]
        public async Task<IActionResult> UpdateAvailability(
            string id,
            [FromQuery] string status)
        {
            var validStatuses = new[]
            {
                "Available Now",
                "On Shift",
                "Unavailable"
            };

            if (!validStatuses.Contains(
                status,
                StringComparer.OrdinalIgnoreCase))
            {
                return BadRequest("Invalid volunteer availability status.");
            }

            var volunteer = await _context.Volunteers.FindAsync(id);

            if (volunteer == null)
                return NotFound();

            volunteer.Availability = validStatuses.First(
                s => string.Equals(
                    s,
                    status,
                    StringComparison.OrdinalIgnoreCase));

            await _context.SaveChangesAsync();

            return Ok(volunteer);
        }

        // DELETE: api/volunteers/{id}
        [HttpDelete("{id}")]
        [Authorize(Roles = "Admin")]
        public async Task<IActionResult> Delete(string id)
        {
            var volunteer = await _context.Volunteers.FindAsync(id);

            if (volunteer == null)
                return NotFound();

            _context.Volunteers.Remove(volunteer);

            await _context.SaveChangesAsync();

            return Ok(new
            {
                message = "Volunteer deleted successfully.",
                volunteerId = id
            });
        }
    }
}
