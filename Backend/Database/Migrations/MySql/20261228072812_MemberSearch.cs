using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace LetsDate.Database.Migrations.MySql
{
    /// <inheritdoc />
    public partial class MemberSearch : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "SearchName",
                table: "Members",
                type: "varchar(150)",
                maxLength: 150,
                nullable: false,
                defaultValue: "",
                collation: "utf8mb4_bin")
                .Annotation("MySql:CharSet", "utf8mb4");

            migrationBuilder.AddColumn<long>(
                name: "TextsClearedRevision",
                table: "Members",
                type: "bigint",
                nullable: false,
                defaultValue: 0L);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "SearchName",
                table: "Members");

            migrationBuilder.DropColumn(
                name: "TextsClearedRevision",
                table: "Members");
        }
    }
}
