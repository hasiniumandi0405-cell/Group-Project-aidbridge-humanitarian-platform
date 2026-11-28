
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Authorization;
using Microsoft.EntityFrameworkCore;
using AidBridge.API.Data;
using AidBridge.API.Models;

namespace AidBridge.API.Controllers
{
    [Authorize]
    [ApiController]
    [Route("api/shelters")]
    public class SheltersController : ControllerBase
    {
        private readonly AidBridgeDbContext _context;

        public SheltersController(AidBridgeDbContext context)
        {
            _context = context;
        }

        // GET: api/shelters
        [HttpGet]
        public async Task<IActionResult> GetAll()
        {
            var shelters = await _context.Shelters
                .AsNoTracking()
                .OrderBy(s => s.Name)
                .ToListAsync();

            return Ok(shelters);
        }

        // GET: api/shelters/{id}
        [HttpGet("{id}")]
        public async Task<IActionResult> GetById(string id)
        {
            var shelter = await _context.Shelters
                .AsNoTracking()
                .FirstOrDefaultAsync(s => s.Id == id);

            if (shelter == null)
                return NotFound();

            return Ok(shelter);
        }

        // POST: api/shelters
        [HttpPost]
        [Authorize(Roles = "Admin,Coordinator")]
        public async Task<IActionResult> Create(
            [FromBody] Shelter shelter)
        {
            if (string.IsNullOrWhiteSpace(shelter.Name))
                return BadRequest("Shelter name is required.");

            if (shelter.TotalCapacity <= 0 ||
                shelter.Occupied < 0 ||
                shelter.Occupied > shelter.TotalCapacity)
            {
                return BadRequest("Invalid shelter capacity or occupancy.");
            }

            if (!IsValidLocation(shelter.Lat, shelter.Lng))
                return BadRequest("Invalid shelter coordinates.");

            shelter.Id = string.IsNullOrWhiteSpace(shelter.Id)
                ? $"SHL-{Guid.NewGuid():N}"
                : shelter.Id.Trim();

            if (await _context.Shelters.AnyAsync(s => s.Id == shelter.Id))
                return Conflict("Shelter ID already exists.");

            shelter.Name = shelter.Name.Trim();
            shelter.Address = shelter.Address?.Trim() ?? string.Empty;
            shelter.Manager = shelter.Manager?.Trim() ?? string.Empty;
            shelter.Contact = shelter.Contact?.Trim() ?? string.Empty;

            shelter.Status = GetShelterStatus(
                shelter.Occupied,
                shelter.TotalCapacity);

            _context.Shelters.Add(shelter);

            await _context.SaveChangesAsync();

            return CreatedAtAction(
                nameof(GetById),
                new { id = shelter.Id },
                shelter);
        }

        // PUT: api/shelters/{id}
        [HttpPut("{id}")]
        [Authorize(Roles = "Admin,Coordinator")]
        public async Task<IActionResult> Update(
            string id,
            [FromBody] Shelter updatedShelter)
        {
            var shelter = await _context.Shelters.FindAsync(id);

            if (shelter == null)
                return NotFound();

            if (string.IsNullOrWhiteSpace(updatedShelter.Name))
                return BadRequest("Shelter name is required.");

            if (updatedShelter.TotalCapacity <= 0 ||
                updatedShelter.Occupied < 0 ||
                updatedShelter.Occupied > updatedShelter.TotalCapacity)
            {
                return BadRequest("Invalid shelter capacity or occupancy.");
            }

            if (!IsValidLocation(updatedShelter.Lat, updatedShelter.Lng))
                return BadRequest("Invalid shelter coordinates.");

            shelter.Name = updatedShelter.Name.Trim();
            shelter.Address = updatedShelter.Address?.Trim() ?? string.Empty;
            shelter.Lat = updatedShelter.Lat;
            shelter.Lng = updatedShelter.Lng;
            shelter.TotalCapacity = updatedShelter.TotalCapacity;
            shelter.Occupied = updatedShelter.Occupied;
            shelter.Manager = updatedShelter.Manager?.Trim() ?? string.Empty;
            shelter.Contact = updatedShelter.Contact?.Trim() ?? string.Empty;

            shelter.Status = GetShelterStatus(
                shelter.Occupied,
                shelter.TotalCapacity);

            await _context.SaveChangesAsync();

            return Ok(shelter);
        }

        // PATCH: api/shelters/{id}/occupancy?count=10
        [HttpPatch("{id}/occupancy")]
        [Authorize(Roles = "Admin,Coordinator")]
        public async Task<IActionResult> UpdateOccupancy(
            string id,
            [FromQuery] int count)
        {
            if (count <= 0)
                return BadRequest("Occupancy count must be greater than zero.");

            var shelter = await _context.Shelters.FindAsync(id);

            if (shelter == null)
                return NotFound();

            int availableSpaces = shelter.TotalCapacity - shelter.Occupied;

            if (count > availableSpaces)
                return BadRequest("Shelter capacity exceeded.");

            shelter.Occupied += count;

            shelter.Status = GetShelterStatus(
                shelter.Occupied,
                shelter.TotalCapacity);

            await _context.SaveChangesAsync();

            return Ok(shelter);
        }

        // DELETE: api/shelters/{id}
        [HttpDelete("{id}")]
        [Authorize(Roles = "Admin")]
        public async Task<IActionResult> Delete(string id)
        {
            var shelter = await _context.Shelters.FindAsync(id);

            if (shelter == null)
                return NotFound();

            _context.Shelters.Remove(shelter);

            await _context.SaveChangesAsync();

            return Ok(new
            {
                message = "Shelter deleted successfully.",
                shelterId = id
            });
        }

        // Calculate shelter status
        private static string GetShelterStatus(
            int occupied,
            int totalCapacity)
        {
            if (occupied >= totalCapacity)
                return "Full";

            double occupancyRate =
                (double)occupied / totalCapacity;

            if (occupancyRate >= 0.85)
                return "Near Capacity";

            return "Active";
        }

        private static bool IsValidLocation(double lat, double lng)
        {
            return lat >= -90 && lat <= 90 &&
                   lng >= -180 && lng <= 180;
        }
    }
}
