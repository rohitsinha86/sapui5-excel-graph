@AbapCatalog.viewEnhancementCategory: [#NONE]
@AccessControl.authorizationCheck: #NOT_REQUIRED
@EndUserText.label: 'Workbook Interface View'
@ObjectModel.usageType: {
  serviceQuality: #X,
  sizeCategory: #S,
  dataClass: #MIXED
}
define root view entity ZI_Workbook
  as select from ztb_workbook
{
  key workbook_uuid      as WorkbookUUID,
      workbook_name      as WorkbookName,
      site_id            as SiteId,
      drive_id           as DriveId,
      item_id            as ItemId,
      worksheet_name     as WorksheetName,
      data_range         as DataRange,
      sync_target        as SyncTarget,

      case status
        when 'A' then 'Active'
        when 'I' then 'Inactive'
        when 'S' then 'Synced'
        when 'E' then 'Error'
        else 'Unknown'
      end                as StatusText,

      status             as Status,
      last_synced_at     as LastSyncedAt,

      @Semantics.user.createdBy: true
      created_by         as CreatedBy,
      @Semantics.systemDateTime.createdAt: true
      created_at         as CreatedAt,
      @Semantics.user.lastChangedBy: true
      last_changed_by    as LastChangedBy,
      @Semantics.systemDateTime.lastChangedAt: true
      last_changed_at    as LastChangedAt,
      @Semantics.systemDateTime.localInstanceLastChangedAt: true
      local_last_changed as LocalLastChanged
}
