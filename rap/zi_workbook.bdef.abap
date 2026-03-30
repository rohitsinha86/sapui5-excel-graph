managed implementation in class ZBP_I_WORKBOOK unique;
strict ( 2 );
with draft;

define behavior for ZI_Workbook alias Workbook
persistent table ztb_workbook
draft table ztb_workbook_d
etag master LocalLastChanged
lock master total etag LastChangedAt
authorization master ( global )
{
  // Standard CRUD operations
  create;
  update;
  delete;

  // Field semantics
  field ( readonly )
    WorkbookUUID,
    CreatedBy,
    CreatedAt,
    LastChangedBy,
    LastChangedAt,
    LocalLastChanged;

  field ( numbering : managed )
    WorkbookUUID;

  field ( mandatory )
    WorkbookName,
    SiteId,
    DriveId,
    ItemId;

  // Custom actions
  action ( features : instance ) syncToJira result [1] $self;
  action ( features : instance ) setActive result [1] $self;
  action ( features : instance ) setInactive result [1] $self;

  // Determinations
  determination setDefaultStatus on modify { create; }
  determination setDefaultRange on modify { create; }

  // Validations
  validation validateWorkbookName on save { create; update; field WorkbookName; }
  validation validateSiteConnection on save { create; update; field SiteId, DriveId; }

  // Draft actions
  draft action Activate optimized;
  draft action Discard;
  draft action Edit;
  draft action Resume;
  draft determine action Prepare
  {
    validation validateWorkbookName;
    validation validateSiteConnection;
  }

  // Side effects for UI refresh
  side effects
  {
    field SyncTarget affects field StatusText;
  }

  mapping for ztb_workbook
  {
    WorkbookUUID   = workbook_uuid;
    WorkbookName   = workbook_name;
    SiteId         = site_id;
    DriveId        = drive_id;
    ItemId         = item_id;
    WorksheetName  = worksheet_name;
    DataRange      = data_range;
    SyncTarget     = sync_target;
    Status         = status;
    LastSyncedAt   = last_synced_at;
    CreatedBy      = created_by;
    CreatedAt      = created_at;
    LastChangedBy  = last_changed_by;
    LastChangedAt  = last_changed_at;
    LocalLastChanged = local_last_changed;
  }
}
