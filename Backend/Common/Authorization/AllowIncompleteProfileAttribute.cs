namespace LetsDate.Common.Authorization;

/// <summary>
/// This endpoint also answers people without a profile, and suspended ones. All others that need a login need an active member. So whoever
/// forgets the attribute closes an endpoint and does not open one.
/// </summary>
/// <remarks>
/// It belongs on everything for moderators and administrators, because the first administrator has no profile, and on what everybody may do
/// with their own data.
/// </remarks>
[AttributeUsage(AttributeTargets.Class | AttributeTargets.Method)]
public sealed class AllowIncompleteProfileAttribute : Attribute;
