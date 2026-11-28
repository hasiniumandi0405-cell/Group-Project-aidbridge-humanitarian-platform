
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Authorization;
using Microsoft.EntityFrameworkCore;
using AidBridge.API.Data;

namespace AidBridge.API.Controllers
{
    [Authorize]
    [ApiController]
    [Route("api/dashboard")]
    public class DashboardController : ControllerBase
    {
        private readonly AidBridgeDbContext _context;

        public DashboardController(AidBridgeDbContext context)
        {
            _context = context;
        }

        // GET: api/dashboard/summary
        [HttpGet("summary")]
        public async Task<IActionResult> GetSummary()
        {
            var totalRequests =
                await _context.Requests.CountAsync();

            var pendingRequests =
                await _context.Requests.CountAsync(
                    r => r.Status == "Pending Review");

            var approvedRequests =
                await _context.Requests.CountAsync(
                    r => r.Status == "Approved");

            var criticalRequests =
                await _context.Requests.CountAsync(
                    r => r.Urgency == "Critical");

            var totalShelters =
                await _context.Shelters.CountAsync();

            var totalResources =
                await _context.Resources.CountAsync();

            var availableResourceQuantity =
                await _context.Resources
                    .Select(r => r.AvailableQuantity)
                    .ToListAsync();

            var totalVolunteers =
                await _context.Volunteers.CountAsync();

            var availableVolunteers =
                await _context.Volunteers.CountAsync(
                    v => v.Availability == "Available Now");

            var totalDonations =
                await _context.Donations.CountAsync();

            var totalNotifications =
                await _context.Notifications.CountAsync();

            var unreadNotifications =
                await _context.Notifications.CountAsync(
                    n => !n.Read);

            var shelterStats = await _context.Shelters
                .AsNoTracking()
                .Select(s => new
                {
                    s.TotalCapacity,
                    s.Occupied
                })
                .ToListAsync();

            int totalCapacity =
                shelterStats.Sum(s => s.TotalCapacity);

            int totalOccupied =
                shelterStats.Sum(s => s.Occupied);

            int availableSpaces =
                totalCapacity - totalOccupied;

            return Ok(new
            {
                GeneratedAt = DateTime.UtcNow,

                Requests = new
                {
                    Total = totalRequests,
                    Pending = pendingRequests,
                    Approved = approvedRequests,
                    Critical = criticalRequests
                },

                Shelters = new
                {
                    Total = totalShelters,
                    TotalCapacity = totalCapacity,
                    Occupied = totalOccupied,
                    AvailableSpaces = availableSpaces
                },

                Resources = new
                {
                    Total = totalResources,
                    AvailableQuantity =
                        availableResourceQuantity.Sum()
                },

                Volunteers = new
                {
                    Total = totalVolunteers,
                    Available = availableVolunteers
                },

                Donations = new
                {
                    Total = totalDonations
                },

                Notifications = new
                {
                    Total = totalNotifications,
                    Unread = unreadNotifications
                }
            });
        }

        // GET: api/dashboard/request-analytics
        [HttpGet("request-analytics")]
        public async Task<IActionResult> GetRequestAnalytics()
        {
            var urgencyStats = await _context.Requests
                .AsNoTracking()
                .GroupBy(r => r.Urgency)
                .Select(g => new
                {
                    Urgency = g.Key,
                    Total = g.Count()
                })
                .ToListAsync();

            var statusStats = await _context.Requests
                .AsNoTracking()
                .GroupBy(r => r.Status)
                .Select(g => new
                {
                    Status = g.Key,
                    Total = g.Count()
                })
                .ToListAsync();

            return Ok(new
            {
                GeneratedAt = DateTime.UtcNow,
                UrgencyStatistics = urgencyStats,
                StatusStatistics = statusStats
            });
        }

        // GET: api/dashboard/recent-requests
        [HttpGet("recent-requests")]
        public async Task<IActionResult> GetRecentRequests()
        {
            var requests = await _context.Requests
                .AsNoTracking()
                .OrderByDescending(r => r.CreatedAt)
                .Take(10)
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

            return Ok(requests);
        }
    }
}
