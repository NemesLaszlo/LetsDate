namespace LetsDate.Services.Members.Settings;

/// <summary>
/// A switch for each optional part of a profile. A part that is off is neither asked nor shown, and is no filter. What members entered stays
/// in the database and is back when the part is on again.
/// </summary>
public class ProfilePartSettings
{
    /// <summary>Default: true, like the others.</summary>
    public bool Height { get; set; } = true;

    public bool Work { get; set; } = true;

    public bool Education { get; set; } = true;

    public bool LookingFor { get; set; } = true;

    public bool Drinking { get; set; } = true;

    public bool Smoking { get; set; } = true;

    public bool Children { get; set; } = true;

    public bool Pets { get; set; } = true;

    public bool Languages { get; set; } = true;
}
