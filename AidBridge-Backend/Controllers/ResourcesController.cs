
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Authorization;
using Microsoft.EntityFrameworkCore;
using AidBridge.API.Data;
using AidBridge.API.Models;

namespace AidBridge.API.Controllers
{
    [Authorize]
    [ApiController]
    [Route("api/resources")]
    public class ResourcesController : ControllerBase
    {
        private readonly AidBridgeDbContext _context;

        public ResourcesController(AidBridgeDbContext context)
        {
            _context = context;
        }

        // GET: api/resources
        [HttpGet]
        public async Task<IActionResult> GetAll()
        {
            var resources = await _context.Resources
                .AsNoTracking()
                .OrderBy(r => r.Name)
                .ToListAsync();

            return Ok(resources);
        }

        // GET: api/resources/{id}
        [HttpGet("{id}")]
        public async Task<IActionResult> GetById(string id)
        {
            var resource = await _context.Resources
                .AsNoTracking()
                .FirstOrDefaultAsync(r => r.Id == id);

            if (resource == null)
                return NotFound();

            return Ok(resource);
        }

        // POST: api/resources
        [HttpPost]
        [Authorize(Roles = "Admin,Coordinator")]
        public async Task<IActionResult> Create(
            [FromBody] Resource resource)
        {
            if (string.IsNullOrWhiteSpace(resource.Name))
                return BadRequest("Resource name is required.");

            if (resource.TotalQuantity < 0 ||
                resource.AvailableQuantity < 0 ||
                resource.AvailableQuantity > resource.TotalQuantity)
            {
                return BadRequest("Invalid resource quantities.");
            }

            resource.Id = string.IsNullOrWhiteSpace(resource.Id)
                ? $"RES-{Guid.NewGuid():N}"
                : resource.Id.Trim();

            if (await _context.Resources.AnyAsync(
                r => r.Id == resource.Id))
            {
                return Conflict("Resource ID already exists.");
            }

            resource.Name = resource.Name.Trim();
            resource.Category = resource.Category.Trim();

            _context.Resources.Add(resource);

            await _context.SaveChangesAsync();

            return CreatedAtAction(
                nameof(GetById),
                new { id = resource.Id },
                resource);
        }

        // PUT: api/resources/{id}
        [HttpPut("{id}")]
        [Authorize(Roles = "Admin,Coordinator")]
        public async Task<IActionResult> Update(
            string id,
            [FromBody] Resource updatedResource)
        {
            var resource = await _context.Resources.FindAsync(id);

            if (resource == null)
                return NotFound();

            if (string.IsNullOrWhiteSpace(updatedResource.Name))
                return BadRequest("Resource name is required.");

            if (updatedResource.TotalQuantity < 0 ||
                updatedResource.AvailableQuantity < 0 ||
                updatedResource.AvailableQuantity >
                updatedResource.TotalQuantity)
            {
                return BadRequest("Invalid resource quantities.");
            }

            resource.Name = updatedResource.Name.Trim();
            resource.Category = updatedResource.Category.Trim();
            resource.TotalQuantity = updatedResource.TotalQuantity;
            resource.AvailableQuantity = updatedResource.AvailableQuantity;
            resource.Unit = updatedResource.Unit.Trim();

            await _context.SaveChangesAsync();

            return Ok(resource);
        }

        // PATCH: api/resources/{id}/allocate?amount=10
        [HttpPatch("{id}/allocate")]
        [Authorize(Roles = "Admin,Coordinator")]
        public async Task<IActionResult> Allocate(
            string id,
            [FromQuery] int amount)
        {
            if (amount <= 0)
                return BadRequest("Allocation amount must be greater than zero.");

            var updatedRows = await _context.Resources
                .Where(r =>
                    r.Id == id &&
                    r.AvailableQuantity >= amount)
                .ExecuteUpdateAsync(setters =>
                    setters.SetProperty(
                        r => r.AvailableQuantity,
                        r => r.AvailableQuantity - amount));

            if (updatedRows == 0)
            {
                var exists = await _context.Resources
                    .AnyAsync(r => r.Id == id);

                if (!exists)
                    return NotFound();

                return BadRequest("Insufficient stock.");
            }

            var updatedResource = await _context.Resources
                .AsNoTracking()
                .FirstOrDefaultAsync(r => r.Id == id);

            return Ok(updatedResource);
        }

        // DELETE: api/resources/{id}
        [HttpDelete("{id}")]
        [Authorize(Roles = "Admin")]
        public async Task<IActionResult> Delete(string id)
        {
            var resource = await _context.Resources.FindAsync(id);

            if (resource == null)
                return NotFound();

            _context.Resources.Remove(resource);

            await _context.SaveChangesAsync();

            return Ok(new
            {
                message = "Resource deleted successfully.",
                resourceId = id
            });
        }
    }
}
