
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Authorization;
using Microsoft.EntityFrameworkCore;
using AidBridge.API.Data;
using AidBridge.API.Models;

namespace AidBridge.API.Controllers
{
    [Authorize]
    [ApiController]
    [Route("api/donations")]
    public class DonationsController : ControllerBase
    {
        private readonly AidBridgeDbContext _context;

        public DonationsController(AidBridgeDbContext context)
        {
            _context = context;
        }

        // GET: api/donations
        [HttpGet]
        public async Task<IActionResult> GetAll()
        {
            var donations = await _context.Donations
                .AsNoTracking()
                .OrderByDescending(d => d.Id)
                .ToListAsync();

            return Ok(donations);
        }

        // GET: api/donations/{id}
        [HttpGet("{id}")]
        public async Task<IActionResult> GetById(string id)
        {
            var donation = await _context.Donations
                .AsNoTracking()
                .FirstOrDefaultAsync(d => d.Id == id);

            if (donation == null)
                return NotFound();

            return Ok(donation);
        }

        // POST: api/donations
        [HttpPost]
        [Authorize(Roles = "Admin,Coordinator")]
        public async Task<IActionResult> RecordDonation(
            [FromBody] Donation donation)
        {
            if (string.IsNullOrWhiteSpace(donation.DonorName))
                return BadRequest("Donor name is required.");

            if (string.IsNullOrWhiteSpace(donation.Type))
                return BadRequest("Donation type is required.");

            if (string.IsNullOrWhiteSpace(donation.Category))
                return BadRequest("Donation category is required.");

            if (string.IsNullOrWhiteSpace(donation.Amount))
                return BadRequest("Donation amount or quantity is required.");

            donation.Id = string.IsNullOrWhiteSpace(donation.Id)
                ? $"DON-{Guid.NewGuid():N}"
                : donation.Id.Trim();

            if (await _context.Donations.AnyAsync(
                d => d.Id == donation.Id))
            {
                return Conflict("Donation ID already exists.");
            }

            donation.DonorName = donation.DonorName.Trim();
            donation.Type = donation.Type.Trim();
            donation.Category = donation.Category.Trim();
            donation.Amount = donation.Amount.Trim();
            donation.Details = donation.Details?.Trim() ?? string.Empty;

            _context.Donations.Add(donation);

            await _context.SaveChangesAsync();

            return CreatedAtAction(
                nameof(GetById),
                new { id = donation.Id },
                donation);
        }

        // PUT: api/donations/{id}
        [HttpPut("{id}")]
        [Authorize(Roles = "Admin,Coordinator")]
        public async Task<IActionResult> Update(
            string id,
            [FromBody] Donation updatedDonation)
        {
            var donation = await _context.Donations.FindAsync(id);

            if (donation == null)
                return NotFound();

            if (string.IsNullOrWhiteSpace(updatedDonation.DonorName) ||
                string.IsNullOrWhiteSpace(updatedDonation.Type) ||
                string.IsNullOrWhiteSpace(updatedDonation.Category) ||
                string.IsNullOrWhiteSpace(updatedDonation.Amount))
            {
                return BadRequest("Donor name, type, category and amount are required.");
            }

            donation.DonorName = updatedDonation.DonorName.Trim();
            donation.Type = updatedDonation.Type.Trim();
            donation.Category = updatedDonation.Category.Trim();
            donation.Details = updatedDonation.Details?.Trim() ?? string.Empty;
            donation.Amount = updatedDonation.Amount.Trim();
            donation.Date = updatedDonation.Date?.Trim() ?? string.Empty;
            donation.Status = updatedDonation.Status?.Trim() ?? donation.Status;

            await _context.SaveChangesAsync();

            return Ok(donation);
        }

        // PATCH: api/donations/{id}/status?status=Distributed
        [HttpPatch("{id}/status")]
        [Authorize(Roles = "Admin,Coordinator")]
        public async Task<IActionResult> UpdateStatus(
            string id,
            [FromQuery] string status)
        {
            if (string.IsNullOrWhiteSpace(status))
                return BadRequest("Donation status is required.");

            var donation = await _context.Donations.FindAsync(id);

            if (donation == null)
                return NotFound();

            donation.Status = status.Trim();

            await _context.SaveChangesAsync();

            return Ok(donation);
        }

        // DELETE: api/donations/{id}
        [HttpDelete("{id}")]
        [Authorize(Roles = "Admin")]
        public async Task<IActionResult> Delete(string id)
        {
            var donation = await _context.Donations.FindAsync(id);

            if (donation == null)
                return NotFound();

            _context.Donations.Remove(donation);

            await _context.SaveChangesAsync();

            return Ok(new
            {
                message = "Donation deleted successfully.",
                donationId = id
            });
        }
    }
}
