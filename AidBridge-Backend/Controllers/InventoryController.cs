
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Authorization;
using Microsoft.EntityFrameworkCore;
using AidBridge.API.Data;
using AidBridge.API.Models;

namespace AidBridge.API.Controllers
{
    [Authorize]
    [ApiController]
    [Route("api/inventory")]
    public class InventoryController : ControllerBase
    {
        private readonly AidBridgeDbContext _context;

        public InventoryController(AidBridgeDbContext context)
        {
            _context = context;
        }

        // GET: api/inventory
        [HttpGet]
        public async Task<IActionResult> GetAllInventory()
        {
            var inventory = await _context.Resources
                .AsNoTracking()
                .OrderBy(r => r.Name)
                .Select(r => new
                {
                    r.Id,
                    r.Name,
                    r.Category,
                    r.TotalQuantity,
                    r.AvailableQuantity,
                    r.Unit
                })
                .ToListAsync();

            return Ok(inventory);
        }

        // GET: api/inventory/{resourceId}
        [HttpGet("{resourceId}")]
        public async Task<IActionResult> GetInventoryById(
            string resourceId)
        {
            var resource = await _context.Resources
                .AsNoTracking()
                .FirstOrDefaultAsync(r => r.Id == resourceId);

            if (resource == null)
                return NotFound("Inventory item not found.");

            return Ok(resource);
        }

        // GET: api/inventory/logs
        [HttpGet("logs")]
        public async Task<IActionResult> GetAllLogs()
        {
            var logs = await _context.InventoryLogs
                .AsNoTracking()
                .OrderByDescending(l => l.LoggedAt)
                .ToListAsync();

            return Ok(logs);
        }

        // GET: api/inventory/logs/{id}
        [HttpGet("logs/{id:int}")]
        public async Task<IActionResult> GetLogById(int id)
        {
            var log = await _context.InventoryLogs
                .AsNoTracking()
                .FirstOrDefaultAsync(l => l.Id == id);

            if (log == null)
                return NotFound("Inventory log not found.");

            return Ok(log);
        }

        // POST: api/inventory/{resourceId}/restock?quantity=100
        [HttpPost("{resourceId}/restock")]
        [Authorize(Roles = "Admin,Coordinator")]
        public async Task<IActionResult> Restock(
            string resourceId,
            [FromQuery] int quantity)
        {
            if (quantity <= 0)
                return BadRequest(
                    "Restock quantity must be greater than zero.");

            var resource = await _context.Resources
                .FirstOrDefaultAsync(r => r.Id == resourceId);

            if (resource == null)
                return NotFound("Inventory item not found.");

            if (resource.TotalQuantity > int.MaxValue - quantity ||
                resource.AvailableQuantity > int.MaxValue - quantity)
            {
                return BadRequest("Stock quantity exceeds the supported limit.");
            }

            resource.TotalQuantity += quantity;
            resource.AvailableQuantity += quantity;

            var log = new InventoryLog
            {
                ItemName = resource.Name,
                Quantity = quantity,
                LoggedAt = DateTime.UtcNow
            };

            _context.InventoryLogs.Add(log);

            await _context.SaveChangesAsync();

            return CreatedAtAction(
                nameof(GetLogById),
                new { id = log.Id },
                new
                {
                    message = "Inventory restocked successfully.",
                    resource,
                    inventoryLog = log
                });
        }

        // POST: api/inventory/{resourceId}/issue?quantity=10
        [HttpPost("{resourceId}/issue")]
        [Authorize(Roles = "Admin,Coordinator")]
        public async Task<IActionResult> IssueStock(
            string resourceId,
            [FromQuery] int quantity)
        {
            if (quantity <= 0)
                return BadRequest(
                    "Issue quantity must be greater than zero.");

            var resource = await _context.Resources
                .FirstOrDefaultAsync(r => r.Id == resourceId);

            if (resource == null)
                return NotFound("Inventory item not found.");

            if (resource.AvailableQuantity < quantity)
                return BadRequest("Insufficient inventory stock.");

            resource.AvailableQuantity -= quantity;

            var log = new InventoryLog
            {
                ItemName = resource.Name,
                Quantity = -quantity,
                LoggedAt = DateTime.UtcNow
            };

            _context.InventoryLogs.Add(log);

            await _context.SaveChangesAsync();

            return Ok(new
            {
                message = "Inventory issued successfully.",
                resource,
                inventoryLog = log
            });
        }
    }
            return Ok(new
        {
        message = "Inventory issued successfully.",
            resource,
            inventoryLog = log
    });
    }

// GET: api/inventory/low-stock?threshold=10
[HttpGet("low-stock")]
public async Task<IActionResult> GetLowStockInventory(
    [FromQuery] int threshold = 10)
{
    if (threshold < 0)
        return BadRequest("Threshold cannot be negative.");

    var lowStock = await _context.Resources
        .AsNoTracking()
        .Where(r => r.AvailableQuantity <= threshold)
        .OrderBy(r => r.AvailableQuantity)
        .Select(r => new
        {
            r.Id,
            r.Name,
            r.Category,
            r.TotalQuantity,
            r.AvailableQuantity,
            r.Unit
        })
        .ToListAsync();

    return Ok(lowStock);
}
}
}
