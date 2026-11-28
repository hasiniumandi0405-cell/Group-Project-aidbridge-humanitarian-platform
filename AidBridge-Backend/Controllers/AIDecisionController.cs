using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Authorization;
using Microsoft.EntityFrameworkCore;
using AidBridge.API.Data;
using AidBridge.API.DTOs;
using AidBridge.API.Services;

namespace AidBridge.API.Controllers
{
    [Authorize]
    [ApiController]
    [Route("api/[controller]")]
    public class AIDecisionController : ControllerBase
    {
        private readonly AidBridgeDbContext _context;
        private readonly IAIService _aiService;

        public AIDecisionController(AidBridgeDbContext context, IAIService aiService)
        {
            _context = context;
            _aiService = aiService;
        }

        [Authorize(Roles = "Admin,Coordinator")]
        [HttpGet("recommendations")]
        public async Task<IActionResult> GetRecommendations()
        {
            var recs = await _context.AIRecommendations.OrderByDescending(r => r.GeneratedAt).ToListAsync();
            return Ok(recs);
        }

        [Authorize(Roles = "Admin,Coordinator")]
        [HttpGet("audit-log")]
        public async Task<IActionResult> GetAuditLogs()
        {
            var logs = await _context.AIDecisionAudits.OrderByDescending(l => l.DecisionTimestamp).ToListAsync();
            return Ok(logs);
        }

        [Authorize(Roles = "Admin,Coordinator")]
        [HttpPost("human-override")]

        public async Task<IActionResult> RecordHumanOverride(
    [FromBody] HumanDecisionDto dto)
        {
            try
            {
                var audit = await _aiService.RecordHumanDecisionAsync(dto);

                return Ok(new
                {
                    message = "Human decision saved and request status updated successfully.",
                    audit
                });
            }
            catch (KeyNotFoundException ex)
            {
                return NotFound(new
                {
                    message = ex.Message
                });
            }
            catch (ArgumentException ex)
            {
                return BadRequest(new
                {
                    message = ex.Message
                });
            }
        }


        [HttpGet("forecast")]
        public async Task<IActionResult> GetForecast()
        {
            var forecast = await _aiService.GenerateCrisisForecastAsync();
            return Ok(forecast);
        }
    }
}