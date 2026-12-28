using LetsDate.Common;
using Microsoft.AspNetCore.Mvc.Filters;

namespace LetsDate.Filters;

/// <summary>Adds the header <c>Retry-After</c> to the answer when a limit was reached. The filter for all errors writes the answer itself.</summary>
internal sealed class RetryAfterFilter : IActionFilter, IOrderedFilter
{
    /// <summary>Closer to the action than the filter for all errors, which has 0. Behind it there would be no exception to see.</summary>
    public int Order => 1;

    public void OnActionExecuting(ActionExecutingContext context)
    {
    }

    public void OnActionExecuted(ActionExecutedContext context)
    {
        if (context.Exception is LimitReachedException limit)
            context.HttpContext.Response.Headers.RetryAfter = $"{limit.RetryAfterSeconds}";
    }
}
