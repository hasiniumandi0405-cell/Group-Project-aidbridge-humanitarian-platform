
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Authorization;
using Microsoft.EntityFrameworkCore;
using AidBridge.API.Data;
using AidBridge.API.Models;

namespace AidBridge.API.Controllers
{
    [Authorize]
    [ApiController]
    [Route("api/shelter-occupancies")]
    public class ShelterOccupanciesController : ControllerBase
    {
        private readonly AidBridgeDbContext _context;

        public ShelterOccupanciesController(
            AidBridgeDbContext context)
        {
            _context = context;
        }

        // GET: api/shelter-occupancies
        [HttpGet]
        public async Task<IActionResult> GetAll()
        {
            var occupancies = await _context.ShelterOccupancies
                .AsNoTracking()
                .OrderBy(s => s.ShelterName)
                .ToListAsync();

            return Ok(occupancies);
        }

        // GET: api/shelter-occupancies/{id}
        [HttpGet("{id:int}")]
        public async Task<IActionResult> GetById(int id)
        {
            var occupancy = await _context.ShelterOccupancies
                .AsNoTracking()
                .FirstOrDefaultAsync(s => s.Id == id);

            if (occupancy == null)
                return NotFound("Shelter occupancy record not found.");

            return Ok(occupancy);
        }

        // POST: api/shelter-occupancies
        [HttpPost]
        [Authorize(Roles = "Admin,Coordinator")]
        public async Task<IActionResult> Create(
            [FromBody] ShelterOccupancy occupancy)
        {
            if (string.IsNullOrWhiteSpace(occupancy.ShelterName))
                return BadRequest("Shelter name is required.");

            if (occupancy.Capacity <= 0)
                return BadRequest("Capacity must be greater than zero.");

            if (occupancy.CurrentOccupants < 0 ||
                occupancy.CurrentOccupants > occupancy.Capacity)
            {
                return BadRequest("Invalid current occupancy.");
            }

            occupancy.Id = 0;
            occupancy.ShelterName = occupancy.ShelterName.Trim();

            _context.ShelterOccupancies.Add(occupancy);

            await _context.SaveChangesAsync();

            return CreatedAtAction(
                nameof(GetById),
                new { id = occupancy.Id },
                occupancy);
        }

        // PUT: api/shelter-occupancies/{id}
        [HttpPut("{id:int}")]
        [Authorize(Roles = "Admin,Coordinator")]
        public async Task<IActionResult> Update(
            int id,
            [FromBody] ShelterOccupancy updatedOccupancy)
        {
            var occupancy = await _context.ShelterOccupancies
                .FirstOrDefaultAsync(s => s.Id == id);

            if (occupancy == null)
                return NotFound("Shelter occupancy record not found.");

            if (string.IsNullOrWhiteSpace(updatedOccupancy.ShelterName))
                return BadRequest("Shelter name is required.");

            if (updatedOccupancy.Capacity <= 0)
                return BadRequest("Capacity must be greater than zero.");

            if (updatedOccupancy.CurrentOccupants < 0 ||
                updatedOccupancy.CurrentOccupants > updatedOccupancy.Capacity)
            {
                return BadRequest("Invalid current occupancy.");
            }

            occupancy.ShelterName = updatedOccupancy.ShelterName.Trim();
            occupancy.CurrentOccupants = updatedOccupancy.CurrentOccupants;
            occupancy.Capacity = updatedOccupancy.Capacity;

            await _context.SaveChangesAsync();

            return Ok(occupancy);
        }

        // PATCH: api/shelter-occupancies/{id}/occupants?change=10
        [HttpPatch("{id:int}/occupants")]
        [Authorize(Roles = "Admin,Coordinator")]
        public async Task<IActionResult> UpdateOccupants(
            int id,
            [FromQuery] int change)
        {
            if (change == 0)
                return BadRequest("Occupancy change cannot be zero.");

            var occupancy = await _context.ShelterOccupancies
                .FirstOrDefaultAsync(s => s.Id == id);

            if (occupancy == null)
                return NotFound("Shelter occupancy record not found.");

            long newOccupancy =
                (long)occupancy.CurrentOccupants + change;

            if (newOccupancy < 0)
                return BadRequest("Occupancy cannot be negative.");

            if (newOccupancy > occupancy.Capacity)
                return BadRequest("Shelter capacity exceeded.");

            occupancy.CurrentOccupants = (int)newOccupancy;

            await _context.SaveChangesAsync();

            return Ok(new
            {
                message = "Shelter occupancy updated successfully.",
                occupancy,
                availableSpaces =
                    occupancy.Capacity - occupancy.CurrentOccupants
            });
        }

        // DELETE: api/shelter-occupancies/{id}
        [HttpDelete("{id:int}")]
        [Authorize(Roles = "Admin")]
        public async Task<IActionResult> Delete(int id)
        {
            var occupancy = await _context.ShelterOccupancies
                .FirstOrDefaultAsync(s => s.Id == id);

            if (occupancy == null)
                return NotFound("Shelter occupancy record not found.");

            _context.ShelterOccupancies.Remove(occupancy);

            await _context.SaveChangesAsync();

            return Ok(new
            {
                message = "Shelter occupancy record deleted successfully.",
                occupancyId = id
            });
        }
    }
}
