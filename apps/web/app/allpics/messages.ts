/**
 * English text for the gallery, the same as the Perl page's strings
 * (`htdocs/allpics.bml.text` and the site-wide `error.*` strings), so
 * both versions read alike.
 */
export const messages = {
  title: "User Pictures",
  current: "Current Pictures",
  default: "Default",
  keywords: "Keywords:",
  error: "Error",
  noParam: "You need to specify a user parameter.",
  noPicsTitle: "No Pictures",
  noPicsBefore: "This user has not uploaded any userpics. ",
  getNotified: "Get notified",
  noPicsAfter: " when they upload one.",
  picsBefore: "Here are the userpics for ",
  picsMiddle: ". ",
  picsAfter: " when they upload a new one.",
  page: "Page: ",
  prev: "« Prev",
  next: "Next »",
  perPage: "Per page: ",
  all: "All",
  columns: "Columns: ",
  auto: "Auto",
  count: (n: number) => `${n} userpic${n === 1 ? "" : "s"}`,
  // `before` + the journal's name + `after`; the purged text has no name.
  unavailable: {
    suspended: {
      title: "Suspended Account",
      name: "Suspended",
      before: (site: string) =>
        `This journal has been either temporarily or permanently suspended by ${site} for policy violation.  If you are `,
      after: ", contact us for more information.",
    },
    deleted: {
      title: "Deleted Account",
      name: "Deleted",
      before: () => "This journal has been deleted.  If you are ",
      after:
        ", you have a period of 14 days from the deletion time to undelete the journal.  After 14 days we will delete all content permanently from our servers.",
    },
    purged: {
      title: "Purged Account",
      name: "Deleted",
      before: () => "This journal has been deleted and purged.",
      after: undefined,
    },
  },
} as const;
