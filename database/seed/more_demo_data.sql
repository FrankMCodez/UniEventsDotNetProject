/* =====================================================================
   More demo data (Frank, I3) - for a fuller presentation
   - 45 students, 4 more organizers (password for every account: Demo@2026)
   - 25 events in every status: Approved (upcoming and past), Pending, Rejected, Cancelled
   - Registrations in every status: Confirmed, Pending, Waitlisted, Rejected, Cancelled,
     plus check-ins for past events, so every dashboard has numbers and charts
   - 4 organizer requests (3 waiting, 1 rejected), 2 inactive students, activity-log history

   Run AFTER UniEvents_Setup.sql (demo_data.sql is optional - run it first if you want it too).
   Safe to run more than once: nothing is added twice. Event dates are counted from today,
   so the data always has events this week, next month and in the past.
   On Azure SQL remove the USE line.
   ===================================================================== */
USE UniEventsDataB;
GO
SET NOCOUNT ON;

-- Every seeded account uses this ASP.NET Core password hash of "Demo@2026".
DECLARE @hash nvarchar(500) = N'AQAAAAIAAYagAAAAEF2WWN1GnCb/xz/N7EA/PwR0EI8opDukBT0MfnubLliM81L5Oq1/0sFtkcaLW8JQbA==';

/* ---------- 1. Students (45) ---------- */
INSERT INTO dbo.Users (FullName, Email, PasswordHash, Role, IsActive)
SELECT v.FullName, v.Email, @hash, N'Student', v.Active
FROM (VALUES
    (N'Aline Kamikazi',      N'aline.kamikazi@student.auca.test', 1),
    (N'Jean Mugabo',         N'jean.mugabo@student.auca.test', 1),
    (N'Grace Uwase',         N'grace.uwase@student.auca.test', 1),
    (N'Patrick Niyonzima',   N'patrick.niyonzima@student.auca.test', 1),
    (N'Divine Umutoni',      N'divine.umutoni@student.auca.test', 1),
    (N'Eric Habimana',       N'eric.habimana@student.auca.test', 1),
    (N'Claudine Mukeshimana',N'claudine.mukeshimana@student.auca.test', 1),
    (N'Olivier Nshimiyimana',N'olivier.nshimiyimana@student.auca.test', 1),
    (N'Sandrine Iradukunda', N'sandrine.iradukunda@student.auca.test', 1),
    (N'Kevin Ishimwe',       N'kevin.ishimwe@student.auca.test', 1),
    (N'Ange Uwimana',        N'ange.uwimana@student.auca.test', 1),
    (N'Fabrice Nkurunziza',  N'fabrice.nkurunziza@student.auca.test', 1),
    (N'Diane Ingabire',      N'diane.ingabire@student.auca.test', 1),
    (N'Samuel Tuyishime',    N'samuel.tuyishime@student.auca.test', 1),
    (N'Josiane Mutesi',      N'josiane.mutesi@student.auca.test', 1),
    (N'Emmanuel Hakizimana', N'emmanuel.hakizimana@student.auca.test', 1),
    (N'Clarisse Uwera',      N'clarisse.uwera@student.auca.test', 1),
    (N'Yves Manzi',          N'yves.manzi@student.auca.test', 1),
    (N'Esther Nyirahabimana',N'esther.nyirahabimana@student.auca.test', 1),
    (N'David Mugisha',       N'david.mugisha@student.auca.test', 1),
    (N'Nadia Umubyeyi',      N'nadia.umubyeyi@student.auca.test', 1),
    (N'Thierry Rukundo',     N'thierry.rukundo@student.auca.test', 1),
    (N'Chantal Murekatete',  N'chantal.murekatete@student.auca.test', 1),
    (N'Moses Bizimana',      N'moses.bizimana@student.auca.test', 1),
    (N'Ruth Akimana',        N'ruth.akimana@student.auca.test', 1),
    (N'Isaac Ndayisaba',     N'isaac.ndayisaba@student.auca.test', 1),
    (N'Ariane Keza',         N'ariane.keza@student.auca.test', 1),
    (N'Gilbert Twagirayezu', N'gilbert.twagirayezu@student.auca.test', 1),
    (N'Vanessa Uwamahoro',   N'vanessa.uwamahoro@student.auca.test', 1),
    (N'Benjamin Ntwari',     N'benjamin.ntwari@student.auca.test', 1),
    (N'Liliane Mukamana',    N'liliane.mukamana@student.auca.test', 1),
    (N'Christian Gatete',    N'christian.gatete@student.auca.test', 1),
    (N'Peace Uwineza',       N'peace.uwineza@student.auca.test', 1),
    (N'Jonathan Shema',      N'jonathan.shema@student.auca.test', 1),
    (N'Solange Nyiraneza',   N'solange.nyiraneza@student.auca.test', 1),
    (N'Daniel Kayitare',     N'daniel.kayitare@student.auca.test', 1),
    (N'Belyse Ishimwe',      N'belyse.ishimwe@student.auca.test', 1),
    (N'Joseph Sibomana',     N'joseph.sibomana@student.auca.test', 1),
    (N'Gloria Umuhoza',      N'gloria.umuhoza@student.auca.test', 1),
    (N'Prince Mutabazi',     N'prince.mutabazi@student.auca.test', 1),
    (N'Honorine Musabyimana',N'honorine.musabyimana@student.auca.test', 1),
    (N'Arnold Cyubahiro',    N'arnold.cyubahiro@student.auca.test', 1),
    (N'Mireille Ineza',      N'mireille.ineza@student.auca.test', 1),
    (N'Steven Kwizera',      N'steven.kwizera@student.auca.test', 0),   -- inactive (admin switched off)
    (N'Pacifique Nsengiyumva', N'pacifique.nsengiyumva@student.auca.test', 0)
) AS v(FullName, Email, Active)
WHERE NOT EXISTS (SELECT 1 FROM dbo.Users u WHERE u.Email = v.Email);

/* ---------- 2. Organizers (4 more; each must set up MFA at first sign-in) ---------- */
INSERT INTO dbo.Users (FullName, Email, PasswordHash, Role)
SELECT v.FullName, v.Email, @hash, N'Organizer'
FROM (VALUES
    (N'Rwanda Tech Club',  N'techclub@unievents.test'),
    (N'Drama Society',     N'drama@unievents.test'),
    (N'Students Union',    N'union@unievents.test'),
    (N'AUCA Chaplaincy',   N'chaplaincy@unievents.test')
) AS v(FullName, Email)
WHERE NOT EXISTS (SELECT 1 FROM dbo.Users u WHERE u.Email = v.Email);

/* ---------- 3. Organizer requests (B3): 3 waiting, 1 rejected ---------- */
UPDATE u SET OrganizerRequestStatus = v.Status, OrganizerRequestReason = v.Reason,
    OrganizerRequestedAt = DATEADD(hour, -v.HoursAgo, SYSDATETIMEOFFSET())
FROM dbo.Users u
JOIN (VALUES
    (N'grace.uwase@student.auca.test',      N'Pending',  N'I chair the AUCA Debate Club and we hold a debate every Thursday.', 2),
    (N'patrick.niyonzima@student.auca.test',N'Pending',  N'I lead the Robotics Lab and want to post our build nights and demos.', 26),
    (N'divine.umutoni@student.auca.test',   N'Pending',  N'Secretary of the Film Club; we screen a film every second Friday.', 70),
    (N'kevin.ishimwe@student.auca.test',    N'Rejected', N'I want to organise parties.', 120)
) AS v(Email, Status, Reason, HoursAgo) ON v.Email = u.Email
WHERE u.OrganizerRequestStatus IS NULL;
GO

/* ---------- 4. Events (25) ---------- */
IF OBJECT_ID('tempdb..#seedEvents') IS NOT NULL DROP TABLE #seedEvents;
CREATE TABLE #seedEvents (
    Title nvarchar(150), Description nvarchar(2000), InDays int, StartTime time(7), Venue nvarchar(150),
    Capacity int, Status nvarchar(20), Category nvarchar(50), Mode nvarchar(20), Organizer nvarchar(150),
    RejectReason nvarchar(300), Interested int   -- how many students try to join (more than Capacity = waitlist)
);

INSERT INTO #seedEvents VALUES
-- Approved, coming up
(N'Hackathon Night', N'Build something in 12 hours with your team. Food, mentors and prizes from Kigali start-ups.', 4, '18:00', N'Main Hall B', 40, N'Approved', N'Academic', N'Open', N'techclub@unievents.test', NULL, 36),
(N'AI Study Jam', N'A hands-on afternoon with machine-learning notebooks. Bring a laptop.', 9, '14:00', N'IT Lab 3', 20, N'Approved', N'Academic', N'Open', N'techclub@unievents.test', NULL, 30),
(N'Web Development Bootcamp', N'Two hours on HTML, CSS and JavaScript for beginners.', 13, '10:00', N'IT Lab 1', 30, N'Approved', N'Academic', N'Approval', N'techclub@unievents.test', NULL, 22),
(N'Open Mic Evening', N'Poetry, songs and comedy from AUCA students. Sign up at the door to perform.', 10, '19:00', N'Amphitheatre', 60, N'Approved', N'Social', N'Open', N'drama@unievents.test', NULL, 25),
(N'Drama Night: The Return', N'The Drama Society''s end-of-semester play.', 15, '18:30', N'Main Auditorium', 25, N'Approved', N'Social', N'Approval', N'drama@unievents.test', NULL, 32),
(N'Career Fair 2026', N'Meet employers from banks, telecoms and NGOs. Bring printed CVs.', 11, '09:00', N'Sports Hall', 150, N'Approved', N'Career', N'Open', N'union@unievents.test', NULL, 38),
(N'CV and Interview Clinic', N'One-to-one CV reviews and mock interviews with HR professionals.', 6, '13:00', N'Library Room 2', 15, N'Approved', N'Career', N'Approval', N'union@unievents.test', NULL, 21),
(N'Year-end Mixer', N'Music, food and games to close the year together.', 19, '17:00', N'Student Centre Garden', 100, N'Approved', N'Social', N'Open', N'union@unievents.test', NULL, 30),
(N'Inter-Faculty Football Cup', N'Final match: Information Technology against Business Administration.', 3, '15:30', N'Sports Ground', 80, N'Approved', N'Sports', N'Open', N'union@unievents.test', NULL, 28),
(N'Basketball 3x3 Tournament', N'Register a team of three. Places are limited.', 8, '16:00', N'Basketball Court', 12, N'Approved', N'Sports', N'Approval', N'union@unievents.test', NULL, 16),
(N'Sabbath Vespers', N'An evening of worship and music to welcome the Sabbath.', 2, '18:00', N'AUCA Church', 200, N'Approved', N'Spiritual', N'Open', N'chaplaincy@unievents.test', NULL, 34),
(N'Christmas Carol Service', N'Carols, readings and a Christmas message for the whole campus.', 17, '17:30', N'AUCA Church', 250, N'Approved', N'Spiritual', N'Open', N'chaplaincy@unievents.test', NULL, 27),
-- Approved, already happened (these have check-ins)
(N'Career Talk: Cloud Jobs', N'Engineers from Kigali talk about careers in cloud computing.', -2, '10:00', N'Hall A', 35, N'Approved', N'Career', N'Open', N'techclub@unievents.test', NULL, 33),
(N'Cyber Security Awareness Day', N'How to protect your accounts and spot phishing.', -6, '09:30', N'Main Auditorium', 50, N'Approved', N'Academic', N'Open', N'techclub@unievents.test', NULL, 29),
(N'Week of Prayer Opening', N'Opening service of the Week of Prayer.', -9, '08:00', N'AUCA Church', 200, N'Approved', N'Spiritual', N'Open', N'chaplaincy@unievents.test', NULL, 40),
(N'Freshers Welcome Party', N'Meet the new students and the clubs on campus.', -21, '16:00', N'Student Centre', 120, N'Approved', N'Social', N'Open', N'union@unievents.test', NULL, 37),
(N'Volleyball Friendly Match', N'AUCA against University of Kigali.', -13, '15:00', N'Sports Ground', 60, N'Approved', N'Sports', N'Open', N'union@unievents.test', NULL, 24),
(N'Theatre Workshop', N'Voice, movement and stage presence with a professional actor.', -4, '14:00', N'Amphitheatre', 18, N'Approved', N'Social', N'Approval', N'drama@unievents.test', NULL, 18),
-- Waiting for admin approval
(N'Cloud Computing Workshop', N'Host your first web app on Azure. Bring a laptop.', 12, '14:00', N'IT Lab 2', 40, N'Pending', N'Academic', N'Open', N'techclub@unievents.test', NULL, 0),
(N'Talent Show Auditions', N'Auditions for the January talent show.', 20, '15:00', N'Amphitheatre', 50, N'Pending', N'Social', N'Approval', N'drama@unievents.test', NULL, 0),
(N'Entrepreneurship Breakfast', N'Breakfast with young founders from Kigali.', 16, '07:30', N'Cafeteria', 40, N'Pending', N'Career', N'Approval', N'union@unievents.test', NULL, 0),
-- Rejected by the admin
(N'All-night Gaming Marathon', N'Twelve hours of games in the computer lab.', 14, '20:00', N'IT Lab 1', 30, N'Rejected', N'Social', N'Open', N'techclub@unievents.test', N'Labs may not be used overnight. Please choose an evening time that ends by 22:00.', 0),
(N'Beach Trip to Rubavu', N'A day trip to Lake Kivu.', 22, '06:00', N'Main Gate', 45, N'Rejected', N'Social', N'Open', N'union@unievents.test', N'Off-campus trips need the Dean of Students'' written approval first.', 0),
-- Cancelled by the organizer
(N'Robotics Demo Day', N'Show-and-tell of the robots built this semester.', 5, '11:00', N'IT Lab 3', 40, N'Cancelled', N'Academic', N'Open', N'techclub@unievents.test', NULL, 15),
(N'Charity Fun Run', N'5 km run around campus to raise money for the community health centre.', -3, '07:00', N'Main Gate', 100, N'Cancelled', N'Sports', N'Open', N'union@unievents.test', NULL, 12);

DECLARE @today date = CAST(SYSDATETIME() AS date);

INSERT INTO dbo.Events (Title, Description, EventDate, StartTime, Venue, Capacity, Status, RegistrationMode,
    RejectReason, CategoryId, OrganizerId)
SELECT s.Title, s.Description, DATEADD(day, s.InDays, @today), s.StartTime, s.Venue, s.Capacity, s.Status, s.Mode,
    s.RejectReason, c.Id, o.Id
FROM #seedEvents s
JOIN dbo.Categories c ON c.Name = s.Category
JOIN dbo.Users o ON o.Email = s.Organizer
WHERE NOT EXISTS (SELECT 1 FROM dbo.Events e WHERE e.Title = s.Title);

/* ---------- 5. Registrations ----------
   For each Approved or Cancelled event, the first "Interested" seeded students (in a mixed order) join it:
   - within capacity: Confirmed (Approval events: some Pending, a few Rejected); about 5% later left (Cancelled)
   - beyond capacity: Waitlisted
   - cancelled events: everyone Cancelled
   - past events: about 80% of confirmed students were checked in, around the start time */
;WITH candidates AS (
    SELECT e.Id AS EventId, e.Capacity, e.Status AS EventStatus, e.RegistrationMode, e.EventDate, e.StartTime,
           u.Id AS UserId, s.Interested,
           ROW_NUMBER() OVER (PARTITION BY e.Id ORDER BY ABS(CHECKSUM(u.Id * 31 + e.Id * 17)), u.Id) AS rn,
           ABS(CHECKSUM(u.Id * 13 + e.Id * 7)) % 100 AS dice
    FROM #seedEvents s
    JOIN dbo.Users o ON o.Email = s.Organizer
    JOIN dbo.Events e ON e.Title = s.Title AND e.OrganizerId = o.Id   -- only events this script created
    CROSS JOIN dbo.Users u
    WHERE s.Status IN (N'Approved', N'Cancelled')
      AND u.Role = N'Student' AND u.IsActive = 1 AND u.Email LIKE N'%@student.auca.test'
),
chosen AS (
    SELECT c.*,
        CASE
            WHEN c.EventStatus = N'Cancelled' THEN N'Cancelled'
            WHEN c.rn > c.Capacity THEN N'Waitlisted'
            WHEN c.RegistrationMode = N'Approval' AND c.EventDate >= @today AND c.dice < 30 THEN N'Pending'
            WHEN c.RegistrationMode = N'Approval' AND c.dice BETWEEN 30 AND 34 THEN N'Rejected'
            WHEN c.dice >= 95 THEN N'Cancelled'
            ELSE N'Confirmed'
        END AS RegStatus,
        -- event start as a local (Kigali, +02:00) date and time
        DATEADD(minute, DATEPART(hour, c.StartTime) * 60 + DATEPART(minute, c.StartTime), CAST(c.EventDate AS datetime2)) AS StartsAt
    FROM candidates c
    WHERE c.rn <= c.Interested
)
INSERT INTO dbo.Registrations (UserId, EventId, Status, RegisteredAt, CheckInTime)
SELECT ch.UserId, ch.EventId, ch.RegStatus,
    CASE
        WHEN ch.EventDate < @today
            THEN TODATETIMEOFFSET(DATEADD(hour, -(24 + ch.dice * 5), ch.StartsAt), '+02:00')
        ELSE DATEADD(minute, -(30 + ch.dice * 97), SYSDATETIMEOFFSET())
    END,
    CASE
        WHEN ch.EventDate < @today AND ch.RegStatus = N'Confirmed' AND ch.dice < 80
            THEN TODATETIMEOFFSET(DATEADD(minute, -20 + (ch.dice % 50), ch.StartsAt), '+02:00')
        ELSE NULL
    END
FROM chosen ch
WHERE NOT EXISTS (SELECT 1 FROM dbo.Registrations r WHERE r.UserId = ch.UserId AND r.EventId = ch.EventId);

/* ---------- 6. Activity-log history (only added once; marked with IP 10.10.0.1) ---------- */
IF NOT EXISTS (SELECT 1 FROM dbo.ActivityLogs WHERE IpAddress = N'10.10.0.1')
BEGIN
    DECLARE @admin int = (SELECT TOP 1 Id FROM dbo.Users WHERE Role = N'Admin' ORDER BY Id);

    -- organizers created their events about three weeks before each event (never in the future)
    INSERT INTO dbo.ActivityLogs (UserId, Action, EntityType, EntityId, Details, IpAddress, CreatedAt)
    SELECT e.OrganizerId, N'EventCreated', N'Event', e.Id, e.Title, N'10.10.0.1',
        CASE WHEN DATEADD(day, -21, e.EventDate) > @today
             THEN DATEADD(day, -2, SYSDATETIMEOFFSET())
             ELSE TODATETIMEOFFSET(DATEADD(hour, 10, CAST(DATEADD(day, -21, e.EventDate) AS datetime2)), '+02:00') END
    FROM #seedEvents s JOIN dbo.Events e ON e.Title = s.Title;

    -- the admin approved or rejected them a day later
    INSERT INTO dbo.ActivityLogs (UserId, Action, EntityType, EntityId, Details, IpAddress, CreatedAt)
    SELECT @admin, CASE WHEN e.Status = N'Rejected' THEN N'EventRejected' ELSE N'EventApproved' END, N'Event', e.Id,
        COALESCE(e.RejectReason, e.Title), N'10.10.0.1',
        CASE WHEN DATEADD(day, -20, e.EventDate) > @today
             THEN DATEADD(day, -1, SYSDATETIMEOFFSET())
             ELSE TODATETIMEOFFSET(DATEADD(hour, 11, CAST(DATEADD(day, -20, e.EventDate) AS datetime2)), '+02:00') END
    FROM #seedEvents s JOIN dbo.Events e ON e.Title = s.Title
    WHERE @admin IS NOT NULL AND e.Status IN (N'Approved', N'Rejected', N'Cancelled');

    -- cancellations by organizers
    INSERT INTO dbo.ActivityLogs (UserId, Action, EntityType, EntityId, Details, IpAddress, CreatedAt)
    SELECT e.OrganizerId, N'EventCancelled', N'Event', e.Id, e.Title, N'10.10.0.1', DATEADD(day, -1, SYSDATETIMEOFFSET())
    FROM #seedEvents s JOIN dbo.Events e ON e.Title = s.Title
    WHERE e.Status = N'Cancelled';

    -- students joining and being checked in (one entry per registration / check-in)
    INSERT INTO dbo.ActivityLogs (UserId, Action, EntityType, EntityId, Details, IpAddress, CreatedAt)
    SELECT r.UserId, N'JoinedEvent', N'Event', r.EventId, r.Status, N'10.10.0.1', r.RegisteredAt
    FROM dbo.Registrations r JOIN dbo.Events e ON e.Id = r.EventId JOIN #seedEvents s ON s.Title = e.Title;

    INSERT INTO dbo.ActivityLogs (UserId, Action, EntityType, EntityId, Details, IpAddress, CreatedAt)
    SELECT e.OrganizerId, N'CheckedIn', N'Event', r.EventId, u.FullName, N'10.10.0.1', r.CheckInTime
    FROM dbo.Registrations r JOIN dbo.Events e ON e.Id = r.EventId JOIN #seedEvents s ON s.Title = e.Title
    JOIN dbo.Users u ON u.Id = r.UserId
    WHERE r.CheckInTime IS NOT NULL;

    -- organizer requests, and a few failed sign-ins in the last day (for the Security card)
    INSERT INTO dbo.ActivityLogs (UserId, Action, EntityType, EntityId, Details, IpAddress, CreatedAt)
    SELECT u.Id, N'OrganizerRequested', N'User', u.Id, u.OrganizerRequestReason, N'10.10.0.1', u.OrganizerRequestedAt
    FROM dbo.Users u WHERE u.Email LIKE N'%@student.auca.test' AND u.OrganizerRequestStatus IS NOT NULL;

    INSERT INTO dbo.ActivityLogs (UserId, Action, EntityType, EntityId, Details, IpAddress, CreatedAt)
    VALUES (NULL, N'SignInFailed', N'User', NULL, N'kevin.ishimwe@student.auca.test', N'10.10.0.1', DATEADD(minute, -95, SYSDATETIMEOFFSET())),
           (NULL, N'SignInFailed', N'User', NULL, N'kevin.ishimwe@student.auca.test', N'10.10.0.1', DATEADD(minute, -94, SYSDATETIMEOFFSET())),
           (NULL, N'SignInFailed', N'User', NULL, N'unknown@gmail.com',               N'10.10.0.1', DATEADD(hour, -6, SYSDATETIMEOFFSET()));
END;

/* ---------- 7. What was loaded ---------- */
SELECT Role, COUNT(*) AS Accounts, SUM(CASE WHEN IsActive = 0 THEN 1 ELSE 0 END) AS Inactive
FROM dbo.Users GROUP BY Role ORDER BY Role;

SELECT e.Status, COUNT(*) AS Events,
    SUM(CASE WHEN e.EventDate >= CAST(SYSDATETIME() AS date) THEN 1 ELSE 0 END) AS Upcoming
FROM dbo.Events e GROUP BY e.Status ORDER BY e.Status;

SELECT r.Status, COUNT(*) AS Registrations, SUM(CASE WHEN r.CheckInTime IS NOT NULL THEN 1 ELSE 0 END) AS CheckedIn
FROM dbo.Registrations r GROUP BY r.Status ORDER BY r.Status;

DROP TABLE #seedEvents;
GO
