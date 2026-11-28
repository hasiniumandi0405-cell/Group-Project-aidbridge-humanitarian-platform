
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using AidBridge.API.Data;
using AidBridge.API.Models;
using AidBridge.API.DTOs;
using AidBridge.API.Services;
using Microsoft.AspNetCore.Authorization;

namespace AidBridge.API.Controllers
{
    [Authorize]
    [ApiController]
    [Route("api/requests")]
    public class RequestsController : ControllerBase
    {
        private readonly AidBridgeDbContext _context;
        private readonly IAIService _aiService;

        public RequestsController(
            AidBridgeDbContext context,
            IAIService aiService)
        {
            _context = context;
            _aiService = aiService;
        }

        // GET: api/requests
        [HttpGet]
        public async Task<IActionResult> GetAll()
        {
            var list = await _context.Requests
                .OrderByDescending(r => r.CreatedAt)
                .ToListAsync();

            return Ok(list);
        }

        // GET: api/requests/{id}
        [HttpGet("{id}")]
        public async Task<IActionResult> GetById(string id)
        {
            var request = await _context.Requests.FindAsync(id);

            if (request == null)
                return NotFound();

            return Ok(request);
        }

        // POST: api/requests
        [HttpPost]
        public async Task<IActionResult> Create(
            [FromBody] AssistanceRequest request)
        {
            if (string.IsNullOrWhiteSpace(request.Id))
            {
                request.Id =
                    $"REQ-{DateTime.UtcNow:yyyy}-{Guid.NewGuid():N}";
            }

            request.CreatedAt = DateTime.UtcNow;

            // Calculate AI priority score
            var aiRec = await _aiService.EvaluateRequestAsync(request);

            request.PriorityScore =
                aiRec.RecommendedPriorityScore;

            _context.Requests.Add(request);

            // Notification creation
            _context.Notifications.Add(new Notification
            {
                Id = $"NOT-{Guid.NewGuid():N}",
                Title = "New Assistance Request Submitted",
                Message = $"A new {request.Urgency} assistance request " +
                          $"({request.Id}) was submitted by {request.FullName}. " +
                          $"Category: {request.Category}.",
                Timestamp = DateTime.UtcNow.ToString("O"),
                Read = false,
                CreatedAt = DateTime.UtcNow
            });


            await _context.SaveChangesAsync();

            return CreatedAtAction(
                nameof(GetById),
                new { id = request.Id },
                request);
        }

        // GET: api/requests/my-requests
        [HttpGet("my-requests")]
        public async Task<IActionResult> GetMyRequests()
        {
            var email = User.Identity?.Name;

            if (string.IsNullOrWhiteSpace(email))
                return Unauthorized();

            var requests = await _context.Requests
                .Where(r => r.Email == email)
                .OrderByDescending(r => r.CreatedAt)
                .ToListAsync();

            return Ok(requests);
        }

        // PATCH: api/requests/{id}/status
        [Authorize(Roles = "Admin,Coordinator")]
        [HttpPatch("{id}/status")]
        public async Task<IActionResult> UpdateStatus(      
            string id,
            [FromBody] UpdateStatusDto dto)
        {
            if (string.IsNullOrWhiteSpace(dto.Status))
                return BadRequest("Status is required.");

            var request = await _context.Requests.FindAsync(id);

            if (request == null)
                return NotFound();

            // Update request status
            await using var transaction =
                await _context.Database.BeginTransactionAsync();

            request.Status = dto.Status;

            await _context.SaveChangesAsync();

            // Record human decision audit
            await _aiService.RecordHumanDecisionAsync(
                new HumanDecisionDto
                {
                    RequestId = id,
                    Decision = dto.Status,
                    OfficerEmail = dto.OfficerEmail
                        ?? "coord@aidbridge.org",
                    Notes = dto.Remarks
                        ?? "Status updated by authorized staff"
                });

            await transaction.CommitAsync();

            return Ok(request);
        }
    }
}
