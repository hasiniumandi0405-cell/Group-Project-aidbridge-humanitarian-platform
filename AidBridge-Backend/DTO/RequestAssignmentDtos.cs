
using System.ComponentModel.DataAnnotations;

namespace AidBridge.API.DTOs
{
    public class AssignVolunteerDto
    {
        [Required]
        public string RequestId { get; set; } = string.Empty;

        [Required]
        public string VolunteerId { get; set; } = string.Empty;

        public string AssignedBy { get; set; } = string.Empty;
    }

    public class AllocateRequestResourceDto
    {
        [Required]
        public string RequestId { get; set; } = string.Empty;

        [Required]
        public string ResourceId { get; set; } = string.Empty;

        [Range(1, int.MaxValue)]
        public int Quantity { get; set; }

        public string AllocatedBy { get; set; } = string.Empty;

        public string Notes { get; set; } = string.Empty;
    }

    public class AssignRequestShelterDto
    {
        [Required]
        public string RequestId { get; set; } = string.Empty;

        [Required]
        public string ShelterId { get; set; } = string.Empty;

        [Range(1, int.MaxValue)]
        public int PeopleCount { get; set; }

        public string AssignedBy { get; set; } = string.Empty;
    }
}
