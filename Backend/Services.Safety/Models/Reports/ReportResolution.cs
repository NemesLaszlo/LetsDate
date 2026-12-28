namespace LetsDate.Services.Safety.Models.Reports;

/// <summary>How a report ended. The names are stored, so an old one keeps its name for good.</summary>
public enum ReportResolution
{
    /// <summary>It is open.</summary>
    None,

    /// <summary>There was nothing wrong.</summary>
    Dismissed,

    /// <summary>The photo was rejected, or was gone already.</summary>
    PhotoRemoved,

    /// <summary>The texts of the profile were emptied.</summary>
    TextsCleared,

    MemberSuspended,

    /// <summary>The reported member's account was deleted before anybody looked. Nobody can choose this.</summary>
    AccountDeleted
}
