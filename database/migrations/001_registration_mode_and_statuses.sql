
/* ================================================================
   UniEvents - Migration 001 (corrected)
   Adds RegistrationMode and updates Registration statuses.
   Non-destructive and safe to rerun after successful completion.
   ================================================================ */

USE UniEventsDataB;
GO

SET XACT_ABORT ON;

-- 1. Pre-flight check: do not migrate unexpected statuses.
IF EXISTS (
    SELECT 1
    FROM dbo.Registrations
    WHERE Status IS NULL
       OR Status NOT IN (
           'Registered', 'Confirmed', 'Pending',
           'Waitlisted', 'Rejected', 'Cancelled'
       )
)
BEGIN
    RAISERROR(
        'Migration stopped: unexpected registration Status values exist. Inspect them before continuing.',
        16, 1
    );
    RETURN;
END;

BEGIN TRANSACTION;

-- 2. Add RegistrationMode if it does not exist.
-- Dynamic SQL avoids compiling references to a new column too early.
IF COL_LENGTH('dbo.Events', 'RegistrationMode') IS NULL
BEGIN
    EXEC(N'
        ALTER TABLE dbo.Events
        ADD RegistrationMode nvarchar(20) NOT NULL
            CONSTRAINT DF_Events_RegistrationMode
            DEFAULT (''Open'');
    ');
END;

-- 3. Ensure RegistrationMode has its default constraint.
IF NOT EXISTS (
    SELECT 1
    FROM sys.default_constraints dc
    JOIN sys.columns c
      ON c.object_id = dc.parent_object_id
     AND c.column_id = dc.parent_column_id
    WHERE dc.parent_object_id = OBJECT_ID(N'dbo.Events')
      AND c.name = N'RegistrationMode'
)
BEGIN
    EXEC(N'
        ALTER TABLE dbo.Events
        ADD CONSTRAINT DF_Events_RegistrationMode
        DEFAULT (''Open'') FOR RegistrationMode;
    ');
END;

-- 4. Ensure RegistrationMode has its CHECK constraint.
IF NOT EXISTS (
    SELECT 1
    FROM sys.check_constraints
    WHERE parent_object_id = OBJECT_ID(N'dbo.Events')
      AND definition LIKE N'%RegistrationMode%'
)
BEGIN
    EXEC(N'
        ALTER TABLE dbo.Events
        ADD CONSTRAINT CK_Events_RegistrationMode
        CHECK (RegistrationMode IN (''Open'', ''Approval''));
    ');
END;

-- 5. Remove the existing DEFAULT constraint on Registrations.Status.
DECLARE @dropDefaultSql nvarchar(max);

SELECT @dropDefaultSql =
    N'ALTER TABLE dbo.Registrations DROP CONSTRAINT '
    + QUOTENAME(dc.name) + N';'
FROM sys.default_constraints dc
JOIN sys.columns c
  ON c.object_id = dc.parent_object_id
 AND c.column_id = dc.parent_column_id
WHERE dc.parent_object_id = OBJECT_ID(N'dbo.Registrations')
  AND c.name = N'Status';

IF @dropDefaultSql IS NOT NULL
    EXEC sp_executesql @dropDefaultSql;

-- 6. Remove existing CHECK constraints involving Status.
DECLARE @dropCheckSql nvarchar(max) = N'';

SELECT @dropCheckSql = @dropCheckSql
    + N'ALTER TABLE dbo.Registrations DROP CONSTRAINT '
    + QUOTENAME(cc.name) + N';'
FROM sys.check_constraints cc
WHERE cc.parent_object_id = OBJECT_ID(N'dbo.Registrations')
  AND (
      cc.parent_column_id =
          COLUMNPROPERTY(
              OBJECT_ID(N'dbo.Registrations'),
              N'Status',
              N'ColumnId'
          )
      OR cc.definition LIKE N'%Status%'
  );

IF LEN(@dropCheckSql) > 0
    EXEC sp_executesql @dropCheckSql;

-- 7. Migrate old status values.
UPDATE dbo.Registrations
SET Status = 'Confirmed'
WHERE Status = 'Registered';

-- 8. Set the new default status.
EXEC(N'
    ALTER TABLE dbo.Registrations
    ADD CONSTRAINT DF_Reg_Status
    DEFAULT (''Confirmed'') FOR Status;
');

-- 9. Add the new allowed-status constraint.
EXEC(N'
    ALTER TABLE dbo.Registrations
    ADD CONSTRAINT CK_Reg_Status
    CHECK (
        Status IN (
            ''Confirmed'',
            ''Pending'',
            ''Waitlisted'',
            ''Rejected'',
            ''Cancelled''
        )
    );
');

COMMIT TRANSACTION;

PRINT 'Migration 001 completed successfully.';
GO
