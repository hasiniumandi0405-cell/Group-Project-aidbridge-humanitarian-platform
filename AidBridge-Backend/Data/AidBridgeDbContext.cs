using Microsoft.EntityFrameworkCore;
using AidBridge.API.Models;

namespace AidBridge.API.Data
{
    public class AidBridgeDbContext : DbContext
    {
        public AidBridgeDbContext(
            DbContextOptions<AidBridgeDbContext> options)
            : base(options)
        {
        }

        public DbSet<User> Users { get; set; }

        public DbSet<AssistanceRequest> Requests { get; set; }

        public DbSet<AIRecommendation> AIRecommendations { get; set; }

        public DbSet<AIDecisionAudit> AIDecisionAudits { get; set; }

        public DbSet<Shelter> Shelters { get; set; }

        public DbSet<Resource> Resources { get; set; }

        public DbSet<Volunteer> Volunteers { get; set; }
        public DbSet<RequestVolunteerAssignment> RequestVolunteerAssignments { get; set; }

        public DbSet<RequestResourceAllocation> RequestResourceAllocations { get; set; }

        public DbSet<RequestShelterAssignment> RequestShelterAssignments { get; set; }

        public DbSet<Donation> Donations { get; set; }

        public DbSet<Notification> Notifications { get; set; }

        public DbSet<InventoryLog> InventoryLogs { get; set; }

        public DbSet<ShelterOccupancy> ShelterOccupancies { get; set; }
    }
}