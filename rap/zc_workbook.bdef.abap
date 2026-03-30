projection;
strict ( 2 );
with draft;

define behavior for ZC_Workbook alias Workbook
{
  use create;
  use update;
  use delete;

  use action syncToJira;
  use action setActive;
  use action setInactive;

  use action Edit;
  use action Activate;
  use action Discard;
  use action Resume;
  use action Prepare;
}
