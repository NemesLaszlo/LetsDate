namespace LetsDate.Common.Authorization;

/// <summary>This endpoint needs a profile, but also answers members whom a moderator has suspended: it is about their own data.</summary>
[AttributeUsage(AttributeTargets.Class | AttributeTargets.Method)]
public sealed class AllowSuspendedAttribute : Attribute;
