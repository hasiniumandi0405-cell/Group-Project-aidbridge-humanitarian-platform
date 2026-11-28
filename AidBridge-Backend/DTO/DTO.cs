namespace AidBridge.API.DTOs
{
    public class RegisterRequestDto
    {
        public string FullName { get; set; } = string.Empty;
        public string Email { get; set; } = string.Empty;
        public string Password { get; set; } = string.Empty;
        public string Role { get; set; } = "Citizen";
        public string Phone { get; set; } = string.Empty;
    }
    public class LoginRequestDto
    {
        public string Email { get; set; } = string.Empty;
        public string Password { get; set; } = string.Empty;
    }

    public class AuthResponseDto
    {
        public int Id { get; set; }
        public string Name { get; set; } = string.Empty;
        public string Email { get; set; } = string.Empty;
        public string Role { get; set; } = string.Empty;
        public string Phone { get; set; } = string.Empty;
        public string? ProfilePic { get; set; }
        public string Token { get; set; } = string.Empty;
    }

    public class UpdateStatusDto
    {
        public string Status { get; set; } = string.Empty;
        public string? OfficerEmail { get; set; }
        public string? Remarks { get; set; }
    }

    public class HumanDecisionDto
    {
        public string RequestId { get; set; } = string.Empty;
        public string Decision { get; set; } = "Approved";
        public string OfficerEmail { get; set; } = string.Empty;
        public string Notes { get; set; } = string.Empty;
    }
}