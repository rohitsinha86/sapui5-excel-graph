@EndUserText.label : 'Workbook Draft Table'
@AbapCatalog.enhancement.category : #NOT_EXTENSIBLE
@AbapCatalog.tableCategory : #TRANSPARENT
@AbapCatalog.deliveryClass : #A
@AbapCatalog.dataMaintenance : #RESTRICTED
define table ztb_workbook_d {

  key mandt          : mandt not null;
  key workbook_uuid  : sysuuid_x16 not null;
  workbook_name      : abap.char(255);
  site_id            : abap.char(100);
  drive_id           : abap.char(100);
  item_id            : abap.char(100);
  worksheet_name     : abap.char(100);
  data_range         : abap.char(50);
  sync_target        : abap.char(50);
  status             : abap.char(20);
  last_synced_at     : tzntstmpl;
  created_by         : abp_creation_user;
  created_at         : abp_creation_tstmpl;
  last_changed_by    : abp_lastchange_user;
  last_changed_at    : abp_lastchange_tstmpl;
  local_last_changed : abp_locinst_lastchange_tstmpl;
  "%admin"           : include sych_bdl_draft_admin_inc;

}
