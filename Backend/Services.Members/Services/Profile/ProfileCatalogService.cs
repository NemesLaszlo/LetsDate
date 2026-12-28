using LetsDate.Common;
using LetsDate.Common.Models;
using LetsDate.Common.Services.Saving;
using LetsDate.Services.Members.Models.Members;
using LetsDate.Services.Members.Models.Profile;
using LetsDate.Services.Members.Models.Profile.DTOs;
using LetsDate.Services.Members.Settings;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;

namespace LetsDate.Services.Members.Services.Profile;

internal sealed class ProfileCatalogService(IMembersDbContext db, IOptionsMonitor<ProfileSettings> settings, TimeProvider time) : IProfileCatalogService
{
    public async Task<ProfileCatalogDTO> GetAsync(CancellationToken cancelToken) => new()
    {
        Questions = [.. (await ListQuestionsAsync(cancelToken)).Where(q => q.Enabled).Select(q => new QuestionDTO { Id = q.Id, Text = q.Text })],
        Interests = [.. (await ListInterestsAsync(cancelToken)).Where(i => i.Enabled).Select(i => new InterestDTO { Id = i.Id, Name = i.Name })],
        Parts = [.. partsOf(settings.CurrentValue.Parts)]
    };

    public Task<AdminQuestionDTO[]> ListQuestionsAsync(CancellationToken cancelToken) => db.Questions.OrderBy(q => q.CreatedAt).ThenBy(q => q.Id)
        .Select(q => new AdminQuestionDTO { Id = q.Id, Text = q.Text, Enabled = q.Enabled }).ToArrayAsync(cancelToken);

    public async Task<AdminQuestionDTO> CreateQuestionAsync(SaveQuestionDTO input, CancellationToken cancelToken)
    {
        var question = new Question { Text = Texts.OneLine(input.Text), Enabled = input.Enabled, CreatedAt = time.GetUtcNow().UtcDateTime };
        db.Questions.Add(question);
        await db.SaveChangesAsync(cancelToken);
        return toDto(question);
    }

    public async Task<AdminQuestionDTO> UpdateQuestionAsync(Guid id, SaveQuestionDTO input, CancellationToken cancelToken)
    {
        var question = await db.Questions.SingleOrDefaultAsync(q => q.Id == id, cancelToken) ?? throw Errors.NotFound("There is no such question.");
        (question.Text, question.Enabled) = (Texts.OneLine(input.Text), input.Enabled);
        await db.SaveChangesAsync(cancelToken);
        return toDto(question);
    }

    public async Task<AdminInterestDTO[]> ListInterestsAsync(CancellationToken cancelToken)
    {
        var interests = await db.Interests.Select(i => new AdminInterestDTO { Id = i.Id, Name = i.Name, Enabled = i.Enabled }).ToArrayAsync(cancelToken);
        return [.. interests.InAlphabet(i => i.Name)];
    }

    public async Task<AdminInterestDTO> CreateInterestAsync(SaveInterestDTO input, CancellationToken cancelToken)
    {
        var name = Texts.OneLine(input.Name);
        var interest = new Interest { Name = name, NameKey = Interest.KeyOf(name), Enabled = input.Enabled };
        db.Interests.Add(interest);
        await saveAsync(interest, cancelToken);
        return toDto(interest);
    }

    public async Task<AdminInterestDTO> UpdateInterestAsync(Guid id, SaveInterestDTO input, CancellationToken cancelToken)
    {
        var interest = await db.Interests.SingleOrDefaultAsync(i => i.Id == id, cancelToken) ?? throw Errors.NotFound("There is no such interest.");
        var name = Texts.OneLine(input.Name);
        (interest.Name, interest.NameKey, interest.Enabled) = (name, Interest.KeyOf(name), input.Enabled);
        await saveAsync(interest, cancelToken);
        return toDto(interest);
    }

    private async Task saveAsync(Interest interest, CancellationToken cancelToken)
    {
        try
        {
            await db.SaveDespiteDeadlocksAsync(cancelToken);
        }
        catch (DbUpdateException)
        {
            // The unique rule decides, because two people can add the same name at the same moment. Each engine reports it in its own way, so look.
            var (id, key) = (interest.Id, interest.NameKey);
            if (await db.Interests.AnyAsync(i => i.NameKey == key && i.Id != id, cancelToken))
                throw Errors.InvalidField(nameof(SaveInterestDTO.Name), "There is an interest with this name.");
            throw;
        }
    }

    private static IEnumerable<ProfilePartDTO> partsOf(ProfilePartSettings on)
    {
        (ProfilePart Part, bool IsOn, string[] Choices)[] parts =
        [
            (ProfilePart.Height, on.Height, []),
            (ProfilePart.Work, on.Work, []),
            (ProfilePart.Education, on.Education, Enum.GetNames<Education>()),
            (ProfilePart.LookingFor, on.LookingFor, Enum.GetNames<LookingFor>()),
            (ProfilePart.Drinking, on.Drinking, Enum.GetNames<Habit>()),
            (ProfilePart.Smoking, on.Smoking, Enum.GetNames<Habit>()),
            (ProfilePart.Children, on.Children, Enum.GetNames<Children>()),
            (ProfilePart.Pets, on.Pets, Enum.GetNames<Pets>()),
            (ProfilePart.Languages, on.Languages, Enum.GetNames<Language>())
        ];
        return parts.Where(p => p.IsOn).Select(p => new ProfilePartDTO { Part = p.Part, Choices = p.Choices });
    }

    private static AdminQuestionDTO toDto(Question question) => new() { Id = question.Id, Text = question.Text, Enabled = question.Enabled };

    private static AdminInterestDTO toDto(Interest interest) => new() { Id = interest.Id, Name = interest.Name, Enabled = interest.Enabled };
}
