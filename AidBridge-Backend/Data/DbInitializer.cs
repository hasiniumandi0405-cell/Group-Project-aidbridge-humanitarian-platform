using AidBridge.API.Models;

namespace AidBridge.API.Data
{
    public static class DbInitializer
    {
        public static   void Initialize(AidBridgeDbContext context)
        {

            if (context.Requests.Any()) return;

            context.Users.AddRange(
                new User { FullName = "Dr. Evelyn Carter", Email = "admin@aidbridge.org", PasswordHash = BCrypt.Net.BCrypt.HashPassword("Admin@2026"), Role = "Admin", Phone = "+1 (555) 901-2345" },
                new User { FullName = "Alex Rivera", Email = "coord@aidbridge.org", PasswordHash = BCrypt.Net.BCrypt.HashPassword("Coord@2026"), Role = "Coordinator", Phone = "+1 (555) 890-1234" },
                new User { FullName = "Elena Rostova", Email = "volunteer@aidbridge.org", PasswordHash = BCrypt.Net.BCrypt.HashPassword("Vol@2026"), Role = "Volunteer", Phone = "+1 (555) 667-7890" },
                new User { FullName = "Maria Santos", Email = "citizen@aidbridge.org", PasswordHash = BCrypt.Net.BCrypt.HashPassword("Citizen@2026"), Role = "Citizen", Phone = "+1 (555) 234-5678" }
            );

            context.Requests.AddRange(
                new AssistanceRequest
                {
                    Id = "REQ-2026-001",
                    FullName = "Maria Santos",
                    Phone = "+1 (555) 234-5678",
                    Email = "maria.santos@example.com",
                    Category = "Emergency Shelter",
                    Description = "Home roof damaged in flash flooding. Family of 5 including 2 infants needs immediate shelter.",
                    PeopleCount = 5,
                    Urgency = "Critical",
                    Address = "142 Riverside Drive, District 3",
                    Lat = 6.9271,
                    Lng = 79.8612,
                    Status = "Pending Review",
                    PriorityScore = 92
                },
                 new AssistanceRequest
                 {
                     Id = "REQ-2026-002",
                     FullName = "David Chen",
                     Phone = "+1 (555) 876-5432",
                     Email = "david.c@example.com",
                     Category = "Medical Support",
                     Description = "Elderly diabetic patient requires insulin storage assistance.",
                     PeopleCount = 2,
                     Urgency = "High",
                     Address = "88 Community Center Blvd, Shelter B",
                     Lat = 6.9150,
                     Lng = 79.8550,
                     Status = "Approved",
                     PriorityScore = 84
                 }
            );

            context.Resources.AddRange(
                 new Resource { Id = "RES-01", Name = "Clean Drinking Water (10L)", Category = "Water", TotalQuantity = 1200, AvailableQuantity = 450, Unit = "Cans" },
                 new Resource { Id = "RES-02", Name = "Emergency Food Ration Kit", Category = "Food", TotalQuantity = 850, AvailableQuantity = 310, Unit = "Packs" }
            );

            context.Shelters.AddRange(
                 new Shelter { Id = "SHL-01", Name = "Central High School Gymnasium", Address = "500 Education Blvd", Lat = 6.9200, Lng = 79.8600, TotalCapacity = 250, Occupied = 195, Manager = "Sarah Jenkins", Contact = "+1 555-0192", Status = "Active" }
            );

            context.SaveChanges();
        }
    }
}
