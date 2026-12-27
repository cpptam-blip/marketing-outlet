#!/bin/sh
# Cần Postgres 16. REV = thư mục migration của app Doanh thu
set -e
cd "$(dirname "$0")/.."; DB=mkt_test; dropdb --if-exists $DB; psql -q -d postgres -c "drop role if exists anon; drop role if exists authenticated"; createdb $DB
for f in tests/db.sql "$REV"/*rev_*.sql supabase/migrations/*.sql tests/db_test.sql; do psql -q -v ON_ERROR_STOP=1 -d $DB -f "$f" 2>&1 | grep -E "ERROR|FAIL|TAT CA|ok " || true; done
