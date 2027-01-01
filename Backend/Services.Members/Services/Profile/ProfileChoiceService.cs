using LetsDate.Common;
using LetsDate.Common.Models;
using LetsDate.Common.Services.Transactions;
using LetsDate.Services.Members.Models.Members.DTOs;
using LetsDate.Services.Members.Models.Profile;
using LetsDate.Services.Members.Models.Profile.DTOs;
using LetsDate.Services.Members.Services.Members;
using Microsoft.EntityFrameworkCore;

namespace LetsDate.Services.Members.Services.Profile;

internal sealed class ProfileChoiceService(IMembersDbContext db, IMemberService members, ITransactionService transactions) : IProfileChoiceService
{
    public async Task<OwnMemberDTO> SetAnswersAsync(Guid memberId, SetAnswersDTO input, CancellationToken cancelToken)
    {
        var ids = input.Answers.Select(a => a.QuestionId).ToArray();
        if (ids.Distinct().Count() < ids.Length)
            throw Errors.InvalidField(nameof(input.Answers), "Answer each question only once.");
        await transactions.RunAsync(async () =>
        {
            await db.TakeOwnForTextsAsync(memberId, input.Revision, cancelToken);
            var own = db.MemberAnswers.Where(a => a.MemberId == memberId);
            var texts = await db.Questions.Where(q => q.Enabled && ids.Contains(q.Id)).ToDictionaryAsync(q => q.Id, q => q.Text, cancelToken);
            // The text of an answer that is there already wins over the one of the question.
            foreach (var old in await own.Select(a => new { a.QuestionId, a.QuestionText }).ToArrayAsync(cancelToken))
                texts[old.QuestionId] = old.QuestionText;
            if (!ids.All(texts.ContainsKey))
                throw Errors.InvalidField(nameof(input.Answers), "One of the questions cannot be chosen any more.");
            await own.ExecuteDeleteAsync(cancelToken);
            db.MemberAnswers.AddRange(input.Answers.Select((answer, position) => new MemberAnswer
            {
                MemberId = memberId,
                Position = position,
                QuestionId = answer.QuestionId,
                QuestionText = texts[answer.QuestionId],
                Answer = Texts.OneLine(answer.Answer)
            }));
            await db.SaveChangesAsync(cancelToken);
        }, cancelToken);
        return await members.GetOwnAsync(memberId, cancelToken);
    }

    public async Task<OwnMemberDTO> SetInterestsAsync(Guid memberId, SetInterestsDTO input, CancellationToken cancelToken)
    {
        var ids = input.InterestIds.Distinct().ToArray();
        await transactions.RunAsync(async () =>
        {
            await db.TakeOwnAsync(memberId, cancelToken);
            var own = db.MemberInterests.Where(i => i.MemberId == memberId);
            var added = ids.Except(await own.Select(i => i.InterestId).ToArrayAsync(cancelToken)).ToArray();
            if (await db.Interests.CountAsync(i => i.Enabled && added.Contains(i.Id), cancelToken) < added.Length)
                throw Errors.InvalidField(nameof(input.InterestIds), "One of the interests cannot be chosen any more.");
            await own.Where(i => !ids.Contains(i.InterestId)).ExecuteDeleteAsync(cancelToken);
            db.MemberInterests.AddRange(added.Select(id => new MemberInterest { MemberId = memberId, InterestId = id }));
            await db.SaveChangesAsync(cancelToken);
        }, cancelToken);
        return await members.GetOwnAsync(memberId, cancelToken);
    }
}
