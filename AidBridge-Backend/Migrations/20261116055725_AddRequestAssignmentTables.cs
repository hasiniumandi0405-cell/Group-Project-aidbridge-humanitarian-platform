using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace AidBridge.API.Migrations
{
    /// <inheritdoc />
    public partial class AddRequestAssignmentTables : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "RequestResourceAllocations",
                columns: table => new
                {
                    Id = table.Column<string>(type: "nvarchar(450)", nullable: false),
                    RequestId = table.Column<string>(type: "nvarchar(450)", nullable: false),
                    ResourceId = table.Column<string>(type: "nvarchar(450)", nullable: false),
                    Quantity = table.Column<int>(type: "int", nullable: false),
                    AllocatedAt = table.Column<DateTime>(type: "datetime2", nullable: false),
                    AllocatedBy = table.Column<string>(type: "nvarchar(max)", nullable: false),
                    Notes = table.Column<string>(type: "nvarchar(max)", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_RequestResourceAllocations", x => x.Id);
                    table.ForeignKey(
                        name: "FK_RequestResourceAllocations_Requests_RequestId",
                        column: x => x.RequestId,
                        principalTable: "Requests",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "FK_RequestResourceAllocations_Resources_ResourceId",
                        column: x => x.ResourceId,
                        principalTable: "Resources",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "RequestShelterAssignments",
                columns: table => new
                {
                    Id = table.Column<string>(type: "nvarchar(450)", nullable: false),
                    RequestId = table.Column<string>(type: "nvarchar(450)", nullable: false),
                    ShelterId = table.Column<string>(type: "nvarchar(450)", nullable: false),
                    PeopleCount = table.Column<int>(type: "int", nullable: false),
                    AssignedAt = table.Column<DateTime>(type: "datetime2", nullable: false),
                    AssignedBy = table.Column<string>(type: "nvarchar(max)", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_RequestShelterAssignments", x => x.Id);
                    table.ForeignKey(
                        name: "FK_RequestShelterAssignments_Requests_RequestId",
                        column: x => x.RequestId,
                        principalTable: "Requests",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "FK_RequestShelterAssignments_Shelters_ShelterId",
                        column: x => x.ShelterId,
                        principalTable: "Shelters",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "RequestVolunteerAssignments",
                columns: table => new
                {
                    Id = table.Column<string>(type: "nvarchar(450)", nullable: false),
                    RequestId = table.Column<string>(type: "nvarchar(450)", nullable: false),
                    VolunteerId = table.Column<string>(type: "nvarchar(450)", nullable: false),
                    AssignedAt = table.Column<DateTime>(type: "datetime2", nullable: false),
                    AssignedBy = table.Column<string>(type: "nvarchar(max)", nullable: false),
                    Status = table.Column<string>(type: "nvarchar(max)", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_RequestVolunteerAssignments", x => x.Id);
                    table.ForeignKey(
                        name: "FK_RequestVolunteerAssignments_Requests_RequestId",
                        column: x => x.RequestId,
                        principalTable: "Requests",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "FK_RequestVolunteerAssignments_Volunteers_VolunteerId",
                        column: x => x.VolunteerId,
                        principalTable: "Volunteers",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateIndex(
                name: "IX_RequestResourceAllocations_RequestId",
                table: "RequestResourceAllocations",
                column: "RequestId");

            migrationBuilder.CreateIndex(
                name: "IX_RequestResourceAllocations_ResourceId",
                table: "RequestResourceAllocations",
                column: "ResourceId");

            migrationBuilder.CreateIndex(
                name: "IX_RequestShelterAssignments_RequestId",
                table: "RequestShelterAssignments",
                column: "RequestId");

            migrationBuilder.CreateIndex(
                name: "IX_RequestShelterAssignments_ShelterId",
                table: "RequestShelterAssignments",
                column: "ShelterId");

            migrationBuilder.CreateIndex(
                name: "IX_RequestVolunteerAssignments_RequestId",
                table: "RequestVolunteerAssignments",
                column: "RequestId");

            migrationBuilder.CreateIndex(
                name: "IX_RequestVolunteerAssignments_VolunteerId",
                table: "RequestVolunteerAssignments",
                column: "VolunteerId");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "RequestResourceAllocations");

            migrationBuilder.DropTable(
                name: "RequestShelterAssignments");

            migrationBuilder.DropTable(
                name: "RequestVolunteerAssignments");
        }
    }
}
