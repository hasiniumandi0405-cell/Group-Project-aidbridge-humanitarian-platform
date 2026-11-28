using AidBridge.API.DTOs;
using AidBridge.API.Models;

namespace AidBridge.API.Services
{
    public interface IAuthService
    {
        Task<AuthResponseDto?> AuthenticateAsync(LoginRequestDto dto);
        Task<AuthResponseDto> RegisterAsync(RegisterRequestDto dto);
        string GenerateJwtToken(User user);
    }
}