using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace LetsDate.Database.Migrations.Sqlite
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
                type: "TEXT",
                maxLength: 150,
                nullable: false,
                defaultValue: "");

            migrationBuilder.AddColumn<long>(
                name: "TextsClearedRevision",
                table: "Members",
                type: "INTEGER",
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
