-- Never add patient names, reasons, consultation data, or chat content to reports.

-- Appointments per day and session type
SELECT (s.starts_at AT TIME ZONE 'Asia/Colombo')::date AS session_day,
       s.session_type,
       COUNT(a.id) AS appointment_count
FROM sessions s
LEFT JOIN appointments a ON a.session_id = s.id
WHERE s.starts_at >= :from AND s.starts_at < :to
GROUP BY session_day, s.session_type
ORDER BY session_day, s.session_type;

-- Physical vs online counts
SELECT s.session_type, COUNT(a.id) AS appointment_count
FROM sessions s
LEFT JOIN appointments a ON a.session_id = s.id
WHERE s.starts_at >= :from AND s.starts_at < :to
GROUP BY s.session_type;

