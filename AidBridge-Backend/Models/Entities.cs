using System.ComponentModel.DataAnnotations;

namespace AidBridge.API.Models
{
    public class User
    {
        [Key]
        public int Id { get; set; }
        [Required]
        public string FullName { get; set; } = string.Empty;
        [Required]
        public string Email { get; set; } = string.Empty;
        [Required]
        public string PasswordHash { get; set; } = string.Empty;
        public string Role { get; set; } = "Citizen";
        public string? ProfilePicturePath { get; set; }
        public string Phone { get; set; } = string.Empty;
        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    }

    public class AssistanceRequest
    {
        [Key]
        public string Id { get; set; } = string.Empty;
        [Required]
        public string FullName { get; set; } = string.Empty;
        public string Phone { get; set; } = string.Empty;
        public string Email { get; set; } = string.Empty;
        [Required]
        public string Category { get; set; } = string.Empty;
        public string Description { get; set; } = string.Empty;
        public int PeopleCount { get; set; } = 1;
        public string Urgency { get; set; } = "Medium";
        public string Address { get; set; } = string.Empty;
        public double Lat { get; set; }
        public double Lng { get; set; }
        public string Status { get; set; } = "Pending Review";
        public int PriorityScore { get; set; }
        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
        public string VulnerabilityFlagsJson { get; set; } = "[]";
    }

    public class AIRecommendation
    {
        [Key]
        public int Id { get; set; }
        public string RequestId { get; set; } = string.Empty;
        public string RecommendedCategory { get; set; } = string.Empty;
        public int RecommendedPriorityScore { get; set; }
        public double Confidence { get; set; }
        public string Rationale { get; set; } = string.Empty;
        public bool IsDuplicate { get; set; }
        public string MatchedShelterId { get; set; } = string.Empty;
        public string MatchedResourceId { get; set; } = string.Empty;
        public DateTime GeneratedAt { get; set; } = DateTime.UtcNow;
    }

    public class AIDecisionAudit
    {
        [Key]
        public int Id { get; set; }
        public string RequestId { get; set; } = string.Empty;
        public string AIRecommendation { get; set; } = string.Empty;
        public double AIConfidence { get; set; }
        public string HumanDecision { get; set; } = string.Empty;
        public string DecidedBy { get; set; } = string.Empty;
        public DateTime DecisionTimestamp { get; set; } = DateTime.UtcNow;
        public string Notes { get; set; } = string.Empty;
    }

    public class Shelter
    {
        [Key]
        public string Id { get; set; } = string.Empty;
        [Required]
        public string Name { get; set; } = string.Empty;
        public string Address { get; set; } = string.Empty;
        public double Lat { get; set; }
        public double Lng { get; set; }
        public int TotalCapacity { get; set; }
        public int Occupied { get; set; }
        public string Manager { get; set; } = string.Empty;
        public string Contact { get; set; } = string.Empty;
        public string Status { get; set; } = "Active";
    }

    public class Resource
    {
        [Key]
        public string Id { get; set; } = string.Empty;
        [Required]
        public string Name { get; set; } = string.Empty;
        public string Category { get; set; } = string.Empty;
        public int TotalQuantity { get; set; }
        public int AvailableQuantity { get; set; }
        public string Unit { get; set; } = string.Empty;
    }

    public class Volunteer
    {
        [Key]
        public string Id { get; set; } = string.Empty;
        [Required]
        public string Name { get; set; } = string.Empty;
        public string Email { get; set; } = string.Empty;
        public string Phone { get; set; } = string.Empty;
        public string SkillsJson { get; set; } = "[]";
        public string Availability { get; set; } = "Available Now";
        public int AssignedTasks { get; set; }
    }

    public class RequestVolunteerAssignment
    {
        [Key]
        public string Id { get; set; } = string.Empty;

        [Required]
        public string RequestId { get; set; } = string.Empty;

        [Required]
        public string VolunteerId { get; set; } = string.Empty;

        public DateTime AssignedAt { get; set; } = DateTime.UtcNow;

        public string AssignedBy { get; set; } = string.Empty;

        public string Status { get; set; } = "Assigned";

        public AssistanceRequest Request { get; set; } = null!;

        public Volunteer Volunteer { get; set; } = null!;
    }

    public class RequestResourceAllocation
    {
        [Key]
        public string Id { get; set; } = string.Empty;

        [Required]
        public string RequestId { get; set; } = string.Empty;

        [Required]
        public string ResourceId { get; set; } = string.Empty;

        public int Quantity { get; set; }

        public DateTime AllocatedAt { get; set; } = DateTime.UtcNow;

        public string AllocatedBy { get; set; } = string.Empty;

        public string Notes { get; set; } = string.Empty;

        public AssistanceRequest Request { get; set; } = null!;

        public Resource Resource { get; set; } = null!;
    }

    public class RequestShelterAssignment
    {
        [Key]
        public string Id { get; set; } = string.Empty;

        [Required]
        public string RequestId { get; set; } = string.Empty;

        [Required]
        public string ShelterId { get; set; } = string.Empty;

        public int PeopleCount { get; set; }

        public DateTime AssignedAt { get; set; } = DateTime.UtcNow;

        public string AssignedBy { get; set; } = string.Empty;

        public AssistanceRequest Request { get; set; } = null!;

        public Shelter Shelter { get; set; } = null!;
    }


    public class Donation
    {
        [Key]
        public string Id { get; set; } = string.Empty;
        public string DonorName { get; set; } = string.Empty;
        public string Type { get; set; } = string.Empty;
        public string Category { get; set; } = string.Empty;
        public string Details { get; set; } = string.Empty;
        public string Amount { get; set; } = string.Empty;
        public string Date { get; set; } = string.Empty;
        public string Status { get; set; } = "Distributed";
    }

    public class Notification
    {
        [Key]
        public string Id { get; set; } = string.Empty;
        public string Title { get; set; } = string.Empty;
        public string Message { get; set; } = string.Empty;
        public string Timestamp { get; set; } = string.Empty;
        public bool Read { get; set; } = false;
        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    }

    public class InventoryLog
    {
        [Key]
        public int Id { get; set; }
        public string ItemName { get; set; } = string.Empty;
        public int Quantity { get; set; }
        public DateTime LoggedAt { get; set; } = DateTime.UtcNow;
    }

    public class ShelterOccupancy
    {
        [Key]
        public int Id { get; set; }
        public string ShelterName { get; set; } = string.Empty;
        public int CurrentOccupants { get; set; }
        public int Capacity { get; set; }
    }

   
}