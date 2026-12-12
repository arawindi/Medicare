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

-- No-show rate: no-shows / non-cancelled appointments
SELECT COUNT(*) FILTER (WHERE a.status = 'NO_SHOW') AS no_shows,
       COUNT(*) FILTER (WHERE a.status <> 'CANCELLED') AS eligible_appointments,
       COALESCE(
           COUNT(*) FILTER (WHERE a.status = 'NO_SHOW')::numeric
           / NULLIF(COUNT(*) FILTER (WHERE a.status <> 'CANCELLED'), 0), 0
       ) AS no_show_rate
FROM appointments a
JOIN sessions s ON s.id = a.session_id
WHERE s.starts_at >= :from AND s.starts_at < :to;

-- Revenue from paid appointments 
SELECT COALESCE(SUM(s.fee_lkr), 0)::numeric(12,2) AS revenue_lkr
FROM appointments a
JOIN sessions s ON s.id = a.session_id
WHERE a.payment_status = 'PAID'
  AND a.status <> 'CANCELLED'
  AND a.created_at >= :from AND a.created_at < :to;

-- Top doctors by completed appointments, with public profile name decrypted by API
SELECT d.id AS doctor_id,
       COUNT(a.id) FILTER (WHERE a.status = 'COMPLETED') AS completed_appointments
FROM doctors d
JOIN sessions s ON s.doctor_id = d.id
LEFT JOIN appointments a ON a.session_id = s.id
WHERE s.starts_at >= :from AND s.starts_at < :to
GROUP BY d.id
ORDER BY completed_appointments DESC, d.id
LIMIT :limit;

-- Average rating per doctor; only approved feedback contributes
SELECT f.doctor_id, ROUND(AVG(f.rating)::numeric, 2) AS average_rating,
       COUNT(*) AS rating_count
FROM feedback f
WHERE f.status = 'APPROVED'
GROUP BY f.doctor_id
ORDER BY average_rating DESC, rating_count DESC;

-- Today's session status summary, using Colombo calendar date
SELECT s.id, s.doctor_id, s.session_type, s.starts_at, s.ends_at,
       s.status, s.max_patients, s.last_appointment_number, s.now_serving_number,
       COUNT(a.id) FILTER (WHERE a.status <> 'CANCELLED') AS active_or_seen_count
FROM sessions s
LEFT JOIN appointments a ON a.session_id = s.id
WHERE (s.starts_at AT TIME ZONE 'Asia/Colombo')::date = :today
GROUP BY s.id
ORDER BY s.starts_at;