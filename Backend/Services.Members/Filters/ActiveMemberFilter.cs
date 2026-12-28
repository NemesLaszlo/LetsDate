using CommonLibraries;
using CommonLibraries.Core.Services.Request;
using LetsDate.Common;
using LetsDate.Common.Authorization;
using LetsDate.Services.Members.Services.Members;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.Filters;

namespace LetsDate.Services.Members.Filters;

/// <summary>
/// Lets only active members in, on every endpoint that needs a login, and notes that they are here. <see cref="AllowIncompleteProfileAttribute"/> and
/// <see cref="AllowSuspendedAttribute"/> are the exceptions.
/// </summary>
/// <remarks>It runs after the check of the permission and before anything is read, so nobody uploads a picture only to be refused.</remarks>
public sealed class ActiveMemberFilter(ICurrentMember members, IMemberActivity activity, IRequestIdService requestId) : IAsyncResourceFilter
{
    public async Task OnResourceExecutionAsync(ResourceExecutingContext context, ResourceExecutionDelegate next)
    {
        var endpoint = context.ActionDescriptor.EndpointMetadata;
        if (!endpoint.OfType<IAllowAnonymous>().Any() && !endpoint.OfType<AllowIncompleteProfileAttribute>().Any())
        {
            var accountId = context.HttpContext.User.GetAccountId();
            var status = await members.GetStatusAsync(accountId, context.HttpContext.RequestAborted);
            AppException? refusal = status switch
            {
                MemberStatus.NoProfile => Errors.ProfileIncomplete(),
                MemberStatus.Suspended when !endpoint.OfType<AllowSuspendedAttribute>().Any() => Errors.MemberSuspended(),
                _ => null
            };
            if (refusal != null)
            {
                // The filter for all errors starts later, so an exception would not reach it.
                context.Result = new ObjectResult(refusal.BuildDto(requestId.RequestId)) { StatusCode = refusal.StatusCode };
                return;
            }
            if (status == MemberStatus.Active)
                await activity.NoteAsync(accountId, context.HttpContext.RequestAborted);
        }
        await next();
    }
}
