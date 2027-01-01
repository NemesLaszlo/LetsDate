namespace LetsDate.Services.Members.Models.Members;

/// <summary>The pets of a member. The names are stored, so an old one keeps its name for good.</summary>
public enum Pets
{
    Dog,
    Cat,

    /// <summary>Dog and cat.</summary>
    Both,

    /// <summary>Pets of another kind.</summary>
    Other,

    /// <summary>No pets, which is an answer. A member who did not answer has no value.</summary>
    None
}
