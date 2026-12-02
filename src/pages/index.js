import React from "react";
import { Container } from "react-bootstrap";
import Icon, { iconNames } from "../components/icon/";
import { Footer, IndexSubNav, Layout, Link, MainContent } from "../components";
import { updates } from "../constants/updates";

const EDBPGAIBannerCard = ({ children }) => (
  <div className="col-xl-12 col-lg-12 col-md-12 col-sm-12 col-xs-12 width=100">
    <div className="card rounded border-secondary shadow-sm mb-4 link-underline">
      <div className="card-body center">
        <div className="d-flex align-items-center align-text-center justify-content-center mb-3">
          <Icon
            iconName={iconNames.EDB_POSTGRES_AI_LOOP}
            className="fill-aquamarine"
            width="64"
            height="64"
          />
          <Link to="/edb-postgres-ai/">
            <h4 className="d-inline align-center card-title m-1 fw-large text-dark display-3">
              <span>EDB Postgres</span>
              <span
                style={{
                  position: "relative",
                  top: "-0.75em",
                  fontSize: "50%",
                }}
              >
                ®
              </span>
              <span> AI</span>
            </h4>
          </Link>
        </div>
        <div className="row">{children}</div>
      </div>
    </div>
  </div>
);

const BannerSubCard = ({ iconName, headingText, to, children }) => (
  <div className="col-xl-3 col-lg-3 col-md-3 col-sm-6 col-xs-12">
    <div className="card rounded border-secondary shadow-sm mb-4">
      <div className="card-body">
        <div className="d-flex px-2 py-1 bg-light align-items-center justify-content-center mb-3">
          <Link to={to} className="link-hover-underline-primary">
            <Icon
              iconName={iconName}
              className="fill-aquamarine"
              width="24"
              height="24"
            />
            <h4 className="d-inline align-center text-dark  card-title m-1">
              {headingText}
            </h4>
          </Link>
        </div>
        <div className="container-fluid">
          <div className="row">{children}</div>
        </div>
      </div>
    </div>
  </div>
);

const BannerWideSubCard = ({ iconName, headingText, to, children }) => (
  <div className="col-xl-12 col-lg-12">
    <div className="card rounded border-secondary shadow-sm mb-4">
      <div className="card-body">
        <div className="d-flex pt-1 ps-1 pb-1 mb-3 bg-light">
          {to && (
            <Link to={to}>
              <Icon
                iconName={iconName}
                className="fill-aquamarine"
                width="24"
                height="24"
              />
              <h4 className="card-title d-inline align-center text-dark m-1 ">
                {headingText}
              </h4>
            </Link>
          )}
          {!to && (
            <div>
              <Icon
                iconName={iconName}
                className="fill-aquamarine"
                width="24"
                height="24"
              />
              <h4 className="d-inline align-center card-title m-1">
                {headingText}
              </h4>
            </div>
          )}
        </div>
        <div className="row col-12">{children}</div>
      </div>
    </div>
  </div>
);

const BannerWideLink = ({ to, className, children }) => (
  <Link
    to={to}
    className={`col-12 col-md-4 py-2 px-5 ${className}`}
    style={{ minwidth: "14em" }}
  >
    {children}
  </Link>
);

const BannerCardLink = ({ to, className, children }) => (
  <Link
    to={to}
    className={`bg-light col-sm-12 m-1 py-1 px-1 justify-content-center ${className}`}
  >
    {children}
  </Link>
);

const BannerDivider = ({ headingText, iconName = "", toUrl = "" }) => {
  const content = (
    <>
      {iconName && (
        <>
          <Icon iconName={iconName} width={20} height={20} /> &nbsp;
        </>
      )}
      {headingText}
    </>
  );
  const styles =
    "fw-bold text-light bg-secondary bg-gradient homepage-banner-divider text-uppercase py-1 px-2 small d-block col-12 mx-1";

  return (
    <div>
      {toUrl ? (
        <Link to={toUrl} className={styles}>
          {content}
        </Link>
      ) : (
        <span className={styles}>{content}</span>
      )}
    </div>
  );
};

const Page = () => {
  return (
    <Layout
      pageMeta={{
        description:
          "EDB Postgres supercharges Postgres with products, services, and support to help you control database risk, manage costs, and scale efficiently.",
        minDeviceWidth: 320,
      }}
      background="white"
    >
      <Container fluid className="p-0 d-flex bg-white">
        <MainContent searchNavLogo={true}>
          <EDBPGAIBannerCard>
            <BannerSubCard
              iconName={iconNames.DATABASE}
              headingText="Databases"
              to="/edb-postgres-ai/databases"
            >
              <BannerCardLink to="/pge/latest">
                Enterprise Postgres
              </BannerCardLink>
              <BannerCardLink to="/epas/latest">
                Enterprise Postgres
                <br />
                (Oracle Compatible)
              </BannerCardLink>
              <BannerCardLink to="/pgd/latest">
                High Availability (PGD)
              </BannerCardLink>
              <BannerCardLink to="/supported-open-source/postgresql/">
                Community PostgreSQL
              </BannerCardLink>
            </BannerSubCard>

            <BannerSubCard
              iconName={iconNames.IMPROVE}
              headingText="Analytics"
              to="/edb-postgres-ai/analytics"
            >
              <BannerCardLink to="/pgaa/latest/">
                Analytics Accelerator (PGAA)
              </BannerCardLink>

              <BannerCardLink to="/supported-open-source/warehousepg/">
                WarehousePG
              </BannerCardLink>

              <BannerCardLink to="/supported-open-source/clickhouse/">
                EDB Postgres AI for ClickHouse®
              </BannerCardLink>
            </BannerSubCard>

            <BannerSubCard
              iconName={iconNames.BRAIN_CIRCUIT}
              headingText="Agent Factory"
              to="/edb-postgres-ai/agent-factory"
            >
              <BannerCardLink to="/edb-postgres-ai/agent-factory/search">
                Search
              </BannerCardLink>
              <BannerCardLink to="/edb-postgres-ai/agent-factory/context">
                Context
              </BannerCardLink>
              <BannerCardLink to="/edb-postgres-ai/agent-factory/runtime">
                Runtime
              </BannerCardLink>
              <BannerCardLink to="/edb-postgres-ai/agent-factory/governance">
                Governance
              </BannerCardLink>
              <BannerCardLink to="/edb-postgres-ai/agent-factory/packages">
                Packages
              </BannerCardLink>
            </BannerSubCard>

            <BannerSubCard
              iconName={iconNames.MODULE}
              headingText="Hybrid Management"
              to="/edb-postgres-ai/latest/hybrid-manager"
            >
              <BannerCardLink to="/edb-postgres-ai/latest/hybrid-manager/overview/">
                Overview
              </BannerCardLink>
              <BannerCardLink to="/edb-postgres-ai/latest/hybrid-manager/using_hybrid_manager">
                Using Hybrid Manager
              </BannerCardLink>
              <BannerCardLink to="/edb-postgres-ai/latest/hybrid-manager/analytics/">
                Analytics
              </BannerCardLink>
              <BannerCardLink to="/edb-postgres-ai/latest/hybrid-manager/using_hybrid_manager/migration">
                Migrations
              </BannerCardLink>
            </BannerSubCard>
          </EDBPGAIBannerCard>

          {/* Sign Post */}

          <div className="container">
            <div className="row">
              {updates.slice(0, 3).map((update) => (
                <div className="col-sm mb-3 me-1" key={update.url}>
                  <div className="mb-2">
                    <div
                      className="new-thing-header"
                      aria-roledescription="badge"
                    >
                      <span className="badge-text fw-bold">What's new</span>
                    </div>
                  </div>

                  <div className="mb-3">
                    <h3 className="card-title mb-2 fw-bold">
                      <Link className="homepage-headling-link" to={update.url}>
                        {update.title}
                      </Link>
                    </h3>
                    <p>
                      <Icon
                        iconName={update.icon}
                        className="fill-orange ms-2 float-end"
                      />
                      {update.description}
                    </p>
                    <div className="d-flex align-items-center">
                      <p>
                        <Link
                          className="btn-sm ms-2"
                          to={update.moreUrl || update.url}
                        >
                          Find out more &rarr;
                        </Link>
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <BannerWideSubCard
            iconName={iconNames.DOWNLOAD}
            headingText="Repositories and Downloading"
            to="/repos/"
          >
            <BannerWideLink to="/repos/getting_started/get_your_token/">
              Get your token
            </BannerWideLink>
            <BannerWideLink to="/repos/getting_started/">
              Getting started
            </BannerWideLink>
            <BannerWideLink to="/repos/working_with_repos/">
              Working with repositories
            </BannerWideLink>
          </BannerWideSubCard>

          <BannerWideSubCard
            iconName={iconNames.IDEA_SHARING}
            headingText="Platforms"
            to="/edb-postgres-ai/platforms-and-tools/"
            className="primary"
          >
            <BannerDivider
              iconName={iconNames.KUBERNETES}
              headingText="Kubernetes"
              toUrl="/edb-postgres-ai/platforms-and-tools/kubernetes/"
            />

            <BannerWideLink to="/postgres_distributed_for_kubernetes/latest/">
              EDB Postgres® AI for CloudNativePG™ Global Cluster
              <br />
              <small>
                <small>Formerly EDB Postgres Distributed for Kubernetes</small>
              </small>
            </BannerWideLink>

            <BannerWideLink to="/edb_plugin_for_cnpg/latest/">
              EDB Postgres® AI Plugin for CloudNativePG™
            </BannerWideLink>

            <BannerWideLink to="/postgres_for_kubernetes/latest/">
              EDB Postgres® AI for CloudNativePG™ Cluster
              <br />
              <small>
                <small>Formerly EDB Postgres for Kubernetes</small>
              </small>
            </BannerWideLink>

            <BannerWideLink to="/supported-open-source/cloud_native_pg/">
              CloudNativePG™
            </BannerWideLink>
          </BannerWideSubCard>

          <BannerWideSubCard
            iconName={iconNames.TOOLBOX}
            headingText="Tools"
            to="/edb-postgres-ai/platforms-and-tools/"
          >
            <BannerDivider
              iconName={iconNames.CONTROL}
              headingText="Management and Monitoring"
              toUrl="/edb-postgres-ai/platforms-and-tools/management/"
            />

            <BannerWideLink to="/pem/latest">
              Postgres Enterprise Manager
            </BannerWideLink>
            <BannerWideLink to="/supported-open-source/pgadmin/">
              pgAdmin
            </BannerWideLink>
            <BannerWideLink to="/edb_plus/latest">EDB*Plus</BannerWideLink>
            <BannerWideLink to="/lasso/latest">Lasso</BannerWideLink>
            <BannerWideLink to="/livecompare/latest">
              LiveCompare
            </BannerWideLink>
            <BannerWideLink to="/pwr/latest">
              Postgres Workload Report
            </BannerWideLink>
            <BannerWideLink to="/edbctl/latest">edbctl</BannerWideLink>

            <BannerDivider
              iconName={iconNames.SECURITY}
              headingText="Security"
              toUrl="/edb-postgres-ai/platforms-and-tools/security/"
            />

            <BannerWideLink to="/edb-postgres-ai/platforms-and-tools/security/tde/">
              Transparent Data Encryption
            </BannerWideLink>
            <BannerWideLink to="/pg_extensions/ldap_sync">
              EDB LDAP Sync
            </BannerWideLink>

            <BannerDivider
              iconName={iconNames.INSTANCES}
              headingText="Automation"
            />

            <BannerWideLink to="/tpa/latest/">
              Trusted Postgres Architect
            </BannerWideLink>

            <BannerDivider
              iconName={iconNames.HIGH_AVAILABILITY}
              headingText="High Availability"
              toUrl="/edb-postgres-ai/platforms-and-tools/high-availability/"
            />

            <BannerWideLink to="/pgd/latest">
              EDB Postgres Distributed (PGD)
            </BannerWideLink>

            <BannerWideLink to="/supported-open-source/repmgr/">
              Replication Manager (repmgr)
            </BannerWideLink>
            <BannerWideLink to="/supported-open-source/patroni/">
              Patroni
            </BannerWideLink>
            <BannerWideLink to="/slony/latest">
              Slony (Deprecated)
            </BannerWideLink>
            <BannerWideLink to="/supported-open-source/pglogical2/">
              pglogical 2
            </BannerWideLink>

            <BannerWideLink to="/efm/latest">Failover Manager</BannerWideLink>

            <BannerDivider
              iconName={iconNames.BACKUP}
              headingText="Backup and Recovery"
              toUrl="/edb-postgres-ai/platforms-and-tools/backup/"
            />

            <BannerWideLink to="/supported-open-source/barman/">
              Barman
            </BannerWideLink>
            <BannerWideLink to="/supported-open-source/pgbackrest/">
              pgBackRest
            </BannerWideLink>

            <BannerDivider
              iconName={iconNames.MIGRATION}
              headingText="Migration"
              toUrl="/migrating/"
            />

            <BannerWideLink to="/migration_portal/latest/">
              Migration Portal
            </BannerWideLink>

            <BannerWideLink to="/migration_toolkit/latest">
              Migration Toolkit
            </BannerWideLink>

            <BannerWideLink to="/migrating/oracle">
              Oracle Migration Handbook
            </BannerWideLink>

            <BannerWideLink to="/eprs/latest">
              Replication Server
            </BannerWideLink>

            <BannerWideLink to="/edb-postgres-ai/latest/hybrid-manager/using_hybrid_manager/migration/">
              Data Migration Service
            </BannerWideLink>

            <BannerWideLink to="/migration-studio/latest/">
              Migration Studio (preview)
            </BannerWideLink>

            <BannerDivider
              iconName={iconNames.CONNECT}
              headingText="Connection Poolers"
              toUrl="/edb-postgres-ai/integration/#connection-poolers"
            />

            <BannerWideLink to="/pgbouncer/latest">PgBouncer</BannerWideLink>
            <BannerWideLink to="/pgpool/latest">pgPool-II</BannerWideLink>

            <BannerDivider
              iconName={iconNames.TOOLS}
              headingText="EDB Postgres Tools"
              toUrl="/tools"
            />

            <BannerWideLink to="/tools/edb_sqlpatch">
              EDB SQL Patch
            </BannerWideLink>

            <BannerWideLink to="/tools/alteruser_utility">
              alteruser
            </BannerWideLink>

            <BannerWideLink to="/tools/agent">EDB Agent</BannerWideLink>

            <BannerWideLink to="/language_pack/latest/">
              Language Pack
            </BannerWideLink>
          </BannerWideSubCard>

          <BannerWideSubCard
            iconName={iconNames.EXTENSION}
            headingText="Extensions"
            to="/pg_extensions"
          >
            <BannerWideLink to="/postgis/latest/">PostGIS</BannerWideLink>

            <BannerWideLink to="/pg_extensions/advanced_storage_pack/">
              EDB Advanced Storage Pack
            </BannerWideLink>

            <BannerWideLink to="/pg_extensions/apache_age/">
              Apache AGE
            </BannerWideLink>

            <BannerWideLink to="/pg_extensions/pg_tuner">
              EDB Postgres Tuner
            </BannerWideLink>

            <BannerWideLink to="/pg_extensions/query_advisor">
              EDB Query Advisor
            </BannerWideLink>

            <BannerWideLink to="/pg_extensions/wait_states">
              EDB Wait States
            </BannerWideLink>

            <BannerWideLink to="/pg_extensions/pg_squeeze">
              PG Squeeze
            </BannerWideLink>

            <BannerWideLink to="/pg_extensions/pgvector">
              pgvector
            </BannerWideLink>

            <BannerWideLink to="/pg_extensions/pg_anonymizer">
              pg_anonymizer
            </BannerWideLink>

            <BannerWideLink to="/pg_extensions/wal2json">
              wal2json
            </BannerWideLink>

            <BannerWideLink to="/pg_extensions/system_stats">
              system_stats
            </BannerWideLink>

            <BannerWideLink to="/pg_extensions/edb_job_scheduler">
              EDB Job Scheduler
            </BannerWideLink>

            <BannerWideLink to="/pg_extensions/pg_failover_slots">
              PG Failover Slots
            </BannerWideLink>

            <BannerWideLink to="/pg_extensions/spl_check/">
              EDB SPL Check
            </BannerWideLink>

            <BannerWideLink to="/pg_extensions/edb_stat_monitor">
              EDB Stat Monitor
            </BannerWideLink>

            <BannerWideLink to="/pg_extensions/pgaudit">pgaudit</BannerWideLink>

            <BannerWideLink to="/pg_extensions/pg_cron">pg_cron</BannerWideLink>

            <BannerWideLink to="/pg_extensions/pg_ivm">pg_ivm</BannerWideLink>

            <BannerWideLink to="/pg_extensions/pgtt">pgtt</BannerWideLink>

            <BannerWideLink to="/pg_extensions/pgrouting">
              pgRouting
            </BannerWideLink>

            <BannerWideLink to="/pg_extensions/sqlprofiler">
              SQL Profiler
            </BannerWideLink>

            <BannerWideLink to="/pg_extensions/set_user">
              set_user
            </BannerWideLink>

            <BannerWideLink to="/pg_extensions/otel">EDB OTEL</BannerWideLink>

            <BannerWideLink to="/pg_extensions/pgfs">PGFS</BannerWideLink>
          </BannerWideSubCard>

          <BannerWideSubCard
            iconName={iconNames.INTEGRATION}
            headingText="Integration"
            to="/edb-postgres-ai/integration"
          >
            <BannerDivider
              headingText="Connectors"
              toUrl="/edb-postgres-ai/integration#connectors"
            />

            <BannerWideLink to="/jdbc_connector/latest">JDBC</BannerWideLink>
            <BannerWideLink to="/net_connector/latest">.NET</BannerWideLink>
            <BannerWideLink to="/ocl_connector/latest">OCL</BannerWideLink>
            <BannerWideLink to="/odbc_connector/latest">ODBC</BannerWideLink>

            <BannerDivider
              headingText="Foreign Data Wrappers"
              toUrl="/edb-postgres-ai/integration#foreign-data-wrappers"
            />
            <BannerWideLink to="/hadoop_data_adapter/latest">
              Hadoop
            </BannerWideLink>
            <BannerWideLink to="/mongo_data_adapter/latest">
              Mongo
            </BannerWideLink>
            <BannerWideLink to="/mysql_data_adapter/latest">
              MySQL
            </BannerWideLink>
            <BannerWideLink to="/tds_data_adapter/latest">TDS</BannerWideLink>

            <BannerDivider
              headingText="Developer Tools"
              toUrl="/edb-postgres-ai/integration#developer-tools"
            />
            <BannerWideLink to="/supported-open-source/postgrest">
              postgREST
            </BannerWideLink>
          </BannerWideSubCard>

          <BannerWideSubCard
            iconName={iconNames.HANDSHAKE}
            headingText="Third Party Integrations"
          >
            <BannerWideLink
              to="/partner_docs/ThalesCipherTrustManager"
              className="col-3"
            >
              Thales CipherTrust Manager
            </BannerWideLink>
            <BannerWideLink
              to="/partner_docs/ThalesCipherTrustTransparentEncryption"
              className="col-3"
            >
              Thales CipherTrust Transparent Encryption
            </BannerWideLink>
            <BannerWideLink to="/partner_docs/HPE">HPE</BannerWideLink>
          </BannerWideSubCard>
          <hr />
          <IndexSubNav />
          <Footer />
        </MainContent>
      </Container>
    </Layout>
  );
};

export default Page;
