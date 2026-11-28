
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http;
using Microsoft.EntityFrameworkCore;
using System.Security.Claims;
using AidBridge.API.Data;
using AidBridge.API.Models;

namespace AidBridge.API.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    [Authorize]
    public class ProfileController : ControllerBase
    {
        private readonly AidBridgeDbContext _context;
        private readonly IWebHostEnvironment _environment;

        public ProfileController(
            AidBridgeDbContext context,
            IWebHostEnvironment environment)
        {
            _context = context;
            _environment = environment;
        }

        // GET: api/profile
        [HttpGet]
        public async Task<IActionResult> GetProfile()
        {
            var userId = User.FindFirstValue(ClaimTypes.NameIdentifier);

            if (!int.TryParse(userId, out int id))
                return Unauthorized();

            var user = await _context.Users.FindAsync(id);

            if (user == null)
                return NotFound("User not found.");

            return Ok(new
            {
                user.Id,
                Name = user.FullName,
                user.Email,
                user.Phone,
                ProfilePic = user.ProfilePicturePath
            });
        }

        // POST: api/profile/picture
        [HttpPost("picture")]
        [Consumes("multipart/form-data")]
        public async Task<IActionResult> UploadPicture(
            IFormFile? file)
        {
            var userId = User.FindFirstValue(ClaimTypes.NameIdentifier);

            if (!int.TryParse(userId, out int id))
                return Unauthorized();

            var user = await _context.Users.FindAsync(id);

            if (user == null)
                return NotFound("User not found.");

            if (file == null || file.Length == 0)
                return BadRequest("Please select an image.");

            if (file.Length > 3 * 1024 * 1024)
                return BadRequest("Image size must be below 3 MB.");

            var extension = await DetectImageExtension(file);

            if (extension == null)
                return BadRequest("Only valid JPG, PNG or WEBP images are allowed.");

            var directory = Path.Combine(
                _environment.ContentRootPath,
                "wwwroot",
                "uploads",
                "profiles"
            );

            Directory.CreateDirectory(directory);

            var fileName = $"{Guid.NewGuid():N}{extension}";
            var fullPath = Path.Combine(directory, fileName);

            await using (var stream = new FileStream(
                fullPath, FileMode.CreateNew))
            {
                await file.CopyToAsync(stream);
            }

            var oldPicture = user.ProfilePicturePath;

            user.ProfilePicturePath = $"/uploads/profiles/{fileName}";

            try
            {
                await _context.SaveChangesAsync();
            }
            catch
            {
                if (System.IO.File.Exists(fullPath))
                    System.IO.File.Delete(fullPath);

                throw;
            }

            DeletePictureFile(oldPicture);

            return Ok(new
            {
                message = "Profile picture uploaded successfully.",
                profilePic = user.ProfilePicturePath
            });
        }

        // DELETE: api/profile/picture
        [HttpDelete("picture")]
        public async Task<IActionResult> RemovePicture()
        {
            var userId = User.FindFirstValue(ClaimTypes.NameIdentifier);

            if (!int.TryParse(userId, out int id))
                return Unauthorized();

            var user = await _context.Users.FindAsync(id);

            if (user == null)
                return NotFound("User not found.");

            var oldPicture = user.ProfilePicturePath;

            user.ProfilePicturePath = null;

            await _context.SaveChangesAsync();

            DeletePictureFile(oldPicture);

            return Ok(new
            {
                message = "Profile picture removed successfully."
            });
        }

        // PUT: api/profile
        [HttpPut]
        public async Task<IActionResult> UpdateProfile(
            [FromBody] UpdateProfileRequest request)
        {
            var userId = User.FindFirstValue(ClaimTypes.NameIdentifier);

            if (!int.TryParse(userId, out int id))
                return Unauthorized();

            var user = await _context.Users.FindAsync(id);

            if (user == null)
                return NotFound("User not found.");

            if (string.IsNullOrWhiteSpace(request.FullName))
                return BadRequest("Full name is required.");

            if (string.IsNullOrWhiteSpace(request.Phone))
                return BadRequest("Phone number is required.");

            if (string.IsNullOrWhiteSpace(request.Email))
                return BadRequest("Email is required.");

            
            user.FullName = request.FullName.Trim();
            user.Phone = request.Phone.Trim();
            user.Email = request.Email.Trim();

            await _context.SaveChangesAsync();

            return Ok(new
            {
                message = "Profile updated successfully.",
                name = user.FullName,
                phone = user.Phone,
                email = user.Email
            });
        }

        // GET: api/profile/users
        [HttpGet("users")]
        [Authorize(Roles = "Admin")]
        public async Task<IActionResult> GetAllUsers()
        {
            var users = await _context.Users
                .Select(u => new
                {
                    u.Id,
                    Name = u.FullName,
                    u.Email,
                    u.Phone,
                    u.Role,
                    ProfilePic = u.ProfilePicturePath
                })
                .ToListAsync();

            return Ok(users);
        }

        // PUT: api/profile/users/{id}
        [Authorize(Roles = "Admin")]
        [HttpPut("users/{id}")]
        public async Task<IActionResult> UpdateUser(
            int id,
            [FromBody] UpdateProfileRequest request)
        {
            var user = await _context.Users.FindAsync(id);

            if (user == null)
                return NotFound("User not found.");

            if (string.IsNullOrWhiteSpace(request.FullName))
                return BadRequest("Full name is required.");

            if (string.IsNullOrWhiteSpace(request.Phone))
                return BadRequest("Phone number is required.");

            if (string.IsNullOrWhiteSpace(request.Email))
                return BadRequest("Email is required.");

            var emailExists = await _context.Users
                .AnyAsync(u =>
                    u.Email == request.Email.Trim() &&
                    u.Id != id);

            if (emailExists)
                return BadRequest("This email is already registered.");

            user.FullName = request.FullName.Trim();
            user.Phone = request.Phone.Trim();
            user.Email = request.Email.Trim();

            await _context.SaveChangesAsync();

            return Ok(new
            {
                message = "User updated successfully.",
                user = new
                {
                    user.Id,
                    Name = user.FullName,
                    user.Email,
                    user.Phone,
                    user.Role,
                    ProfilePic = user.ProfilePicturePath
                }
            });
        }


        // DELETE: api/profile/users/{id}
        [Authorize(Roles = "Admin")]
        [HttpDelete("users/{id}")]
        public async Task<IActionResult> DeleteUser(int id)
        {
            var user = await _context.Users.FindAsync(id);

            if (user == null)
                return NotFound("User not found.");

            _context.Users.Remove(user);

            await _context.SaveChangesAsync();

            return Ok(new
            {
                message = "User deleted successfully."
            });
        }

        // Validate actual image file signature
        private static async Task<string?> DetectImageExtension(
            IFormFile file)
        {
            var header = new byte[12];

            await using var stream = file.OpenReadStream();

            var read = await stream.ReadAsync(header.AsMemory());

            // JPG
            if (read >= 3 &&
                header[0] == 0xFF &&
                header[1] == 0xD8 &&
                header[2] == 0xFF)
                return ".jpg";

            // PNG
            if (read >= 8 &&
                header[0] == 0x89 &&
                header[1] == 0x50 &&
                header[2] == 0x4E &&
                header[3] == 0x47 &&
                header[4] == 0x0D &&
                header[5] == 0x0A &&
                header[6] == 0x1A &&
                header[7] == 0x0A)
                return ".png";

            // WEBP
            if (read >= 12 &&
                header[0] == 'R' &&
                header[1] == 'I' &&
                header[2] == 'F' &&
                header[3] == 'F' &&
                header[8] == 'W' &&
                header[9] == 'E' &&
                header[10] == 'B' &&
                header[11] == 'P')
                return ".webp";

            return null;
        }

        // Delete previous profile picture safely
        private void DeletePictureFile(string? oldPath)
        {
            if (string.IsNullOrWhiteSpace(oldPath))
                return;

            var fileName = Path.GetFileName(oldPath);

            if (string.IsNullOrWhiteSpace(fileName))
                return;

            var directory = Path.Combine(
                _environment.ContentRootPath,
                "wwwroot",
                "uploads",
                "profiles"
            );

            var fullPath = Path.Combine(directory, fileName);

            if (System.IO.File.Exists(fullPath))
                System.IO.File.Delete(fullPath);
        }
    }
}
