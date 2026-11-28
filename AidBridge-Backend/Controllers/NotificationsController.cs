
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Authorization;
using Microsoft.EntityFrameworkCore;
using AidBridge.API.Data;
using AidBridge.API.Models;

namespace AidBridge.API.Controllers
{
    [Authorize]
    [ApiController]
    [Route("api/notifications")]
    public class NotificationsController : ControllerBase
    {
        private readonly AidBridgeDbContext _context;

        public NotificationsController(AidBridgeDbContext context)
        {
            _context = context;
        }

        // GET: api/notifications
        [HttpGet]
        public async Task<IActionResult> GetAll()
        {
            var notifications = await _context.Notifications
                .AsNoTracking()
                .OrderByDescending(n => n.CreatedAt)
                .ToListAsync();

            return Ok(notifications);
        }

        // GET: api/notifications/{id}
        [HttpGet("{id}")]
        public async Task<IActionResult> GetById(string id)
        {
            var notification = await _context.Notifications
                .AsNoTracking()
                .FirstOrDefaultAsync(n => n.Id == id);

            if (notification == null)
                return NotFound();

            return Ok(notification);
        }

        // POST: api/notifications
        [HttpPost]
        [Authorize(Roles = "Admin,Coordinator")]
        public async Task<IActionResult> Create(
            [FromBody] Notification notification)
        {
            if (string.IsNullOrWhiteSpace(notification.Title))
                return BadRequest("Notification title is required.");

            if (string.IsNullOrWhiteSpace(notification.Message))
                return BadRequest("Notification message is required.");

            notification.Id = string.IsNullOrWhiteSpace(notification.Id)
                ? $"NOT-{Guid.NewGuid():N}"
                : notification.Id.Trim();

            if (await _context.Notifications.AnyAsync(
                n => n.Id == notification.Id))
            {
                return Conflict("Notification ID already exists.");
            }

            notification.Title = notification.Title.Trim();
            notification.Message = notification.Message.Trim();
            notification.Timestamp = DateTime.UtcNow.ToString("O");
            notification.CreatedAt = DateTime.UtcNow;
            notification.Read = false;

            _context.Notifications.Add(notification);

            await _context.SaveChangesAsync();

            return CreatedAtAction(
                nameof(GetById),
                new { id = notification.Id },
                notification);
        }

        // PUT: api/notifications/{id}
        [HttpPut("{id}")]
        [Authorize(Roles = "Admin,Coordinator")]
        public async Task<IActionResult> Update(
            string id,
            [FromBody] Notification updatedNotification)
        {
            var notification = await _context.Notifications.FindAsync(id);

            if (notification == null)
                return NotFound();

            if (string.IsNullOrWhiteSpace(updatedNotification.Title) ||
                string.IsNullOrWhiteSpace(updatedNotification.Message))
            {
                return BadRequest("Title and message are required.");
            }

            notification.Title = updatedNotification.Title.Trim();
            notification.Message = updatedNotification.Message.Trim();
            notification.Timestamp = DateTime.UtcNow.ToString("O");

            await _context.SaveChangesAsync();

            return Ok(notification);
        }

        // PATCH: api/notifications/{id}/read?isRead=true
        [HttpPatch("{id}/read")]
        public async Task<IActionResult> UpdateReadStatus(
            string id,
            [FromQuery] bool? isRead)
        {
            if (isRead == null)
                return BadRequest("Read status is required.");

            var notification = await _context.Notifications.FindAsync(id);

            if (notification == null)
                return NotFound();

            notification.Read = isRead.Value;

            await _context.SaveChangesAsync();

            return Ok(notification);
        }

        // DELETE: api/notifications/{id}
        [HttpDelete("{id}")]
        [Authorize(Roles = "Admin")]
        public async Task<IActionResult> Delete(string id)
        {
            var notification = await _context.Notifications.FindAsync(id);

            if (notification == null)
                return NotFound();

            _context.Notifications.Remove(notification);

            await _context.SaveChangesAsync();

            return Ok(new
            {
                message = "Notification deleted successfully.",
                notificationId = id
            });
        }
    }
}
