-- Hourly escalations inside the database (run after 010_platform.sql)
create extension if not exists pg_cron;
select cron.unschedule(jobid) from cron.job where jobname = 'qcin-escalations';
select cron.schedule('qcin-escalations', '0 * * * *', 'select public.run_escalations()');
