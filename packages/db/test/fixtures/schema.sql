-- The tables packages/db reads, cut down to the columns it uses, with the
-- types insanejournal-perl's bin/upgrading/update-db-general.pl gives
-- them. Tests load this into an empty database (global and cluster tables
-- side by side, as a one-database site has them) and fill it with
-- made-up accounts.

CREATE TABLE user (
  userid int(10) unsigned NOT NULL auto_increment,
  user char(15) default NULL,
  statusvis char(1) NOT NULL default 'V',
  name char(50) default NULL,
  defaultpicid int(10) unsigned default NULL,
  journaltype char(1) NOT NULL default 'P',
  clusterid tinyint(3) unsigned NOT NULL default 0,
  dversion tinyint(3) unsigned NOT NULL default 0,
  PRIMARY KEY (userid),
  UNIQUE KEY user (user)
);

CREATE TABLE userproplist (
  upropid smallint(5) unsigned NOT NULL auto_increment,
  name varchar(50) default NULL,
  indexed enum('1','0') NOT NULL default '1',
  cldversion tinyint(3) unsigned NOT NULL default 0,
  datatype enum('char','num','bool','blobchar') NOT NULL default 'char',
  PRIMARY KEY (upropid),
  UNIQUE KEY name (name)
);

CREATE TABLE userprop (
  userid int(10) unsigned NOT NULL default '0',
  upropid smallint(5) unsigned NOT NULL default '0',
  value varchar(60) default NULL,
  PRIMARY KEY (userid, upropid)
);

CREATE TABLE userproplite (
  userid int(10) unsigned NOT NULL default '0',
  upropid smallint(5) unsigned NOT NULL default '0',
  value varchar(255) default NULL,
  PRIMARY KEY (userid, upropid)
);

CREATE TABLE userproplite2 (
  userid int(10) unsigned NOT NULL default '0',
  upropid smallint(5) unsigned NOT NULL default '0',
  value varchar(255) default NULL,
  PRIMARY KEY (userid, upropid)
);

CREATE TABLE userpic2 (
  picid int(10) unsigned NOT NULL,
  userid int(10) unsigned NOT NULL default '0',
  fmt char(1) default NULL,
  width smallint(6) NOT NULL default '0',
  height smallint(6) NOT NULL default '0',
  state char(1) NOT NULL default 'N',
  picdate datetime default NULL,
  md5base64 char(22) NOT NULL default '',
  comment varchar(255) BINARY NOT NULL default '',
  flags tinyint(1) unsigned NOT NULL default 0,
  location enum('blob','disk','mogile','s3') default NULL,
  url varchar(255) default NULL,
  PRIMARY KEY (userid, picid)
);

CREATE TABLE userpicmap2 (
  userid int(10) unsigned NOT NULL default '0',
  kwid int(10) unsigned NOT NULL default '0',
  picid int(10) unsigned NOT NULL default '0',
  PRIMARY KEY (userid, kwid)
);

CREATE TABLE userkeywords (
  userid int(10) unsigned NOT NULL default '0',
  kwid int(10) unsigned NOT NULL default '0',
  keyword varchar(80) BINARY NOT NULL,
  PRIMARY KEY (userid, kwid),
  UNIQUE KEY (userid, keyword)
);
