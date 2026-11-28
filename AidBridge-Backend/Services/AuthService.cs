
using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;
using AidBridge.API.Data;
using AidBridge.API.DTOs;
using AidBridge.API.Models;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using Microsoft.Extensions.Configuration;

namespace AidBridge.API.Services
{
    public class AuthService : IAuthService
    {
        private readonly AidBridgeDbContext _context;
        private readonly IConfiguration _config;

        public AuthService(
            AidBridgeDbContext context,
            IConfiguration config)
        {
            _context = context;
            _config = config;
        }

        // USER LOGIN
        public async Task<AuthResponseDto?> AuthenticateAsync(
            LoginRequestDto dto)
        {
            if (string.IsNullOrWhiteSpace(dto.Email) ||
                string.IsNullOrEmpty(dto.Password))
            {
                return null;
            }

            var email = dto.Email.Trim().ToUpperInvariant();

            var user = await _context.Users.FirstOrDefaultAsync(
                u => u.Email.ToUpper() == email
            );

            if (user == null ||
                !BCrypt.Net.BCrypt.Verify(
                    dto.Password,
                    user.PasswordHash))
            {
                return null;
            }

            return new AuthResponseDto
            {
                Id = user.Id,
                Name = user.FullName,
                Email = user.Email,
                Role = user.Role,
                Phone = user.Phone,
                ProfilePic = user.ProfilePicturePath,
                Token = GenerateJwtToken(user)
            };
        }

        // USER REGISTRATION
        public async Task<AuthResponseDto> RegisterAsync(
            RegisterRequestDto dto)
        {
            var email = dto.Email.Trim();

            var normalizedEmail = email.ToUpperInvariant();

            var existing = await _context.Users.AnyAsync(
                u => u.Email.ToUpper() == normalizedEmail
            );

            if (existing)
            {
                throw new InvalidOperationException(
                    "User already exists.");
            }

            var newUser = new User
            {
                FullName = dto.FullName.Trim(),
                Email = email,

                PasswordHash =
                    BCrypt.Net.BCrypt.HashPassword(dto.Password),

                // Public registration gets Citizen role only.
                Role = "Citizen",

                Phone = dto.Phone
            };

            _context.Users.Add(newUser);

            await _context.SaveChangesAsync();

            return new AuthResponseDto
            {
                Id = newUser.Id,
                Name = newUser.FullName,
                Email = newUser.Email,
                Role = newUser.Role,
                Phone = newUser.Phone,
                ProfilePic = newUser.ProfilePicturePath,
                Token = GenerateJwtToken(newUser)
            };
        }

        // GENERATE JWT TOKEN
        public string GenerateJwtToken(User user)
        {
            var secretKey = _config["JwtSettings:SecretKey"];

            if (string.IsNullOrWhiteSpace(secretKey))
            {
                throw new InvalidOperationException(
                    "JWT SecretKey is missing.");
            }

            var keyBytes = Encoding.UTF8.GetBytes(secretKey);

            if (keyBytes.Length < 32)
            {
                throw new InvalidOperationException(
                    "JWT SecretKey must be at least 32 bytes.");
            }

            var issuer = _config["JwtSettings:Issuer"];
            var audience = _config["JwtSettings:Audience"];

            if (string.IsNullOrWhiteSpace(issuer) ||
                string.IsNullOrWhiteSpace(audience))
            {
                throw new InvalidOperationException(
                    "JWT Issuer or Audience is missing.");
            }

            var expiryHours = int.TryParse(
                _config["JwtSettings:ExpiryHours"],
                out var hours) && hours > 0
                    ? hours
                    : 12;

            var key = new SymmetricSecurityKey(keyBytes);

            var credentials = new SigningCredentials(
                key,
                SecurityAlgorithms.HmacSha256
            );

            var claims = new[]
            {
                new Claim(
                    JwtRegisteredClaimNames.Sub,
                    user.Id.ToString()
                ),

                new Claim(
                    JwtRegisteredClaimNames.Email,
                    user.Email
                ),

                new Claim(
                    ClaimTypes.NameIdentifier,
                    user.Id.ToString()
                ),

                new Claim(
                    ClaimTypes.Name,
                    user.FullName
                ),

                new Claim(
                    ClaimTypes.Role,
                    user.Role
                )
            };

            var token = new JwtSecurityToken(
                issuer: issuer,
                audience: audience,
                claims: claims,
                notBefore: DateTime.UtcNow,
                expires: DateTime.UtcNow.AddHours(expiryHours),
                signingCredentials: credentials
            );

            return new JwtSecurityTokenHandler()
                .WriteToken(token);
        }
    }
}
