
using System;
using System.Linq;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using AidBridge.API.Data;

namespace AidBridge.API.Controllers
{
    [ApiController]
    [Route("api/reports")]
    [Authorize(Roles = "Admin,Coordinator")]
    public class ReportsController : ControllerBase
    {
        private readonly AidBridgeDbContext _context;

        public ReportsController(AidBridgeDbContext context)
        {
            _context = context;
        }

        // GET: api/reports/requests
        [HttpGet("requests")]
        public async Task<IActionResult> GetRequestReport(
            [FromQuery] string? status,
            [FromQuery] string? urgency,
            [FromQuery] DateTime? fromDate,
            [FromQuery] DateTime? toDate)
        {
            if (fromDate.HasValue && toDate.HasValue &&
                fromDate.Value.Date > toDate.Value.Date)
            {
                return BadRequest(new
                {
                    message = "From date cannot be later than to date."
                });
            }

            var query = _context.Requests.AsNoTracking();

            if (!string.IsNullOrWhiteSpace(status))
                query = query.Where(r => r.Status == status);

            if (!string.IsNullOrWhiteSpace(urgency))
                query = query.Where(r => r.Urgency == urgency);

            if (fromDate.HasValue)
            {
                var startDate = fromDate.Value.Date;
                query = query.Where(r => r.CreatedAt >= startDate);
            }

            if (toDate.HasValue)
            {
                var endDate = toDate.Value.Date.AddDays(1);
                query = query.Where(r => r.CreatedAt < endDate);
            }

            var records = await query
                .OrderByDescending(r => r.CreatedAt)
                .Select(r => new
                {
                    r.Id,
                    r.FullName,
                    r.Category,
                    r.Urgency,
                    r.Status,
                    r.PriorityScore,
                    r.CreatedAt
                })
                .ToListAsync();

            return Ok(new
            {
                GeneratedAt = DateTime.UtcNow,
                TotalRecords = records.Count,
                Filters = new { status, urgency, fromDate, toDate },
                Records = records
            });
        }

        // GET: api/reports/inventory
        [HttpGet("inventory")]
        public async Task<IActionResult> GetInventoryReport(
            [FromQuery] DateTime? fromDate,
            [FromQuery] DateTime? toDate)
        {
            if (fromDate.HasValue && toDate.HasValue &&
                fromDate.Value.Date > toDate.Value.Date)
            {
                return BadRequest(new
                {
                    message = "From date cannot be later than to date."
                });
            }

            var resources = await _context.Resources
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

            var logQuery = _context.InventoryLogs.AsNoTracking();

            if (fromDate.HasValue)
            {
                var startDate = fromDate.Value.Date;
                logQuery = logQuery.Where(l => l.LoggedAt >= startDate);
            }

            if (toDate.HasValue)
            {
                var endDate = toDate.Value.Date.AddDays(1);
                logQuery = logQuery.Where(l => l.LoggedAt < endDate);
            }

            var logs = await logQuery
                .OrderByDescending(l => l.LoggedAt)
                .Select(l => new
                {
                    l.Id,
                    l.ItemName,
                    l.Quantity,
                    l.LoggedAt
                })
                .ToListAsync();

            var movementSummary = logs
                .GroupBy(l => l.ItemName)
                .Select(g => new
                {
                    ItemName = g.Key,
                    TotalRestocked = g
                        .Where(l => l.Quantity > 0)
                        .Sum(l => l.Quantity),
                    TotalIssued = g
                        .Where(l => l.Quantity < 0)
                        .Sum(l => -l.Quantity)
                })
                .ToList();

            return Ok(new
            {
                GeneratedAt = DateTime.UtcNow,
                TotalResources = resources.Count,
                Resources = resources,
                MovementSummary = movementSummary,
                InventoryLogs = logs
            });
        }

        // GET: api/reports/donations
        [HttpGet("donations")]
        public async Task<IActionResult> GetDonationReport(
            [FromQuery] string? status)
        {
            var query = _context.Donations.AsNoTracking();

            if (!string.IsNullOrWhiteSpace(status))
                query = query.Where(d => d.Status == status);

            var donations = await query
                .Select(d => new
                {
                    d.Id,
                    d.DonorName,
                    d.Type,
                    d.Category,
                    d.Details,
                    d.Amount,
                    d.Date,
                    d.Status
                })
                .ToListAsync();

            var statusSummary = donations
                .GroupBy(d => d.Status)
                .Select(g => new
                {
                    Status = g.Key,
                    Count = g.Count()
                })
                .ToList();

            return Ok(new
            {
                GeneratedAt = DateTime.UtcNow,
                TotalDonations = donations.Count,
                StatusSummary = statusSummary,
                Donations = donations
            });
        }

        // GET: api/reports/volunteers
        [HttpGet("volunteers")]
        public async Task<IActionResult> GetVolunteerReport()
        {
            var volunteers = await _context.Volunteers
                .AsNoTracking()
                .OrderBy(v => v.Name)
                .Select(v => new
                {
                    v.Id,
                    v.Name,
                    v.Email,
                    v.Availability,
                    v.AssignedTasks
                })
                .ToListAsync();

            var availabilitySummary = volunteers
                .GroupBy(v => v.Availability)
                .Select(g => new
                {
                    Availability = g.Key,
                    Count = g.Count()
                })
                .ToList();

            return Ok(new
            {
                GeneratedAt = DateTime.UtcNow,
                TotalVolunteers = volunteers.Count,
                TotalAssignedTasks = volunteers.Sum(v => v.AssignedTasks),
                AvailabilitySummary = availabilitySummary,
                Volunteers = volunteers
            });
        }
    }
}
