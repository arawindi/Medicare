package com.medichannel.controller;

import com.medichannel.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import java.math.BigDecimal;
import java.sql.Date;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.*;

@RestController
@RequestMapping("/api/manager/dashboard")
@PreAuthorize("hasRole('MANAGER')")
@RequiredArgsConstructor
@Transactional(readOnly=true)
public class ManagerDashboardController {
    private final JdbcTemplate jdbc;
    private final UserRepository users;
    private static final ZoneId COLOMBO=ZoneId.of("Asia/Colombo");

    @GetMapping
    public Map<String,Object> dashboard() {
        LocalDate today=LocalDate.now(COLOMBO);
        List<Map<String,Object>> sessions=jdbc.queryForList(
          "select s.id,d.user_id,sp.name as specialisation, "+
          "to_char(s.starts_at at time zone 'Asia/Colombo','HH24:MI') as start_time, "+
          "to_char(s.ends_at at time zone 'Asia/Colombo','HH24:MI') as end_time, "+
          "s.session_type::text as type, r.name as room, s.status::text as status, "+
          "s.now_serving_number as now_serving,s.max_patients as max_patients, "+
          "count(a.id) filter(where a.status<>'CANCELLED') as booked_count "+
          "from sessions s join doctors d on d.id=s.doctor_id "+
          "join specialisations sp on sp.id=d.specialisation_id "+
          "left join rooms r on r.id=s.room_id "+
          "left join appointments a on a.session_id=s.id "+
          "where (s.starts_at at time zone 'Asia/Colombo')::date=? "+
          "group by s.id,d.user_id,sp.name,r.name order by s.starts_at",Date.valueOf(today));
        List<Map<String,Object>> todaySessions=sessions.stream().map(x->{
            Map<String,Object> out=new LinkedHashMap<>();
            Long userId=((Number)x.get("user_id")).longValue();
            out.put("id",x.get("id"));
            out.put("doctorName",users.findById(userId).map(u->u.getFullName()).orElse("Doctor"));
            out.put("specialisation",x.get("specialisation"));
            out.put("startTime",x.get("start_time"));out.put("endTime",x.get("end_time"));
            out.put("type",x.get("type"));out.put("room",x.get("room"));
            out.put("status",x.get("status"));
            int now=((Number)x.get("now_serving")).intValue();
            out.put("nowServing",now==0?null:now);
            out.put("bookedCount",x.get("booked_count"));out.put("maxPatients",x.get("max_patients"));
            return out;
        }).toList();

        Map<LocalDate,Long> daily=new HashMap<>();
        jdbc.query("select (s.starts_at at time zone 'Asia/Colombo')::date as day, "+
            "count(a.id) as total from sessions s left join appointments a on a.session_id=s.id "+
            "where (s.starts_at at time zone 'Asia/Colombo')::date between ? and ? "+
            "group by day",rs->{daily.put(rs.getDate("day").toLocalDate(),rs.getLong("total"));},
            Date.valueOf(today.minusDays(6)),Date.valueOf(today));
        List<Map<String,Object>> perDay=new ArrayList<>();
        for(int i=6;i>=0;i--){LocalDate day=today.minusDays(i);
            perDay.add(Map.of("date",day.toString(),"count",daily.getOrDefault(day,0L)));}
        Map<String,Long> byType=new HashMap<>();
        jdbc.query("select s.session_type::text as type,count(a.id) as total "+
            "from sessions s left join appointments a on a.session_id=s.id group by s.session_type",
            rs->{byType.put(rs.getString("type"),rs.getLong("total"));});
        BigDecimal revenue=jdbc.queryForObject(
            "select coalesce(sum(s.fee_lkr),0) from appointments a join sessions s on s.id=a.session_id "+
            "where a.payment_status='PAID' and a.status<>'CANCELLED'",BigDecimal.class);
        BigDecimal rate=jdbc.queryForObject(
            "select coalesce(round(100.0*count(*) filter(where status='NO_SHOW') "+
            "/nullif(count(*) filter(where status<>'CANCELLED'),0),2),0) from appointments",BigDecimal.class);
        List<Map<String,Object>> topDoctors=jdbc.queryForList(
            "select d.user_id,count(a.id) filter(where a.status='COMPLETED') as completed "+
            "from doctors d left join sessions s on s.doctor_id=d.id "+
            "left join appointments a on a.session_id=s.id group by d.id order by completed desc limit 10")
            .stream().map(x->Map.<String,Object>of(
                "name",users.findById(((Number)x.get("user_id")).longValue())
                    .map(u->u.getFullName()).orElse("Doctor"),
                "appointments",x.get("completed"))).toList();
        List<Map<String,Object>> ratings=jdbc.queryForList(
            "select d.user_id,round(avg(f.rating)::numeric,2) as average,count(f.id) as total "+
            "from feedback f join doctors d on d.id=f.doctor_id "+
            "where f.status='APPROVED' group by d.id order by average desc limit 10")
            .stream().map(x->Map.<String,Object>of(
                "doctorName",users.findById(((Number)x.get("user_id")).longValue())
                    .map(u->u.getFullName()).orElse("Doctor"),
                "average",x.get("average"),"count",x.get("total"))).toList();
        Map<String,Object> report=new LinkedHashMap<>();
        report.put("appointmentsPerDay",perDay);
        report.put("physicalCount",byType.getOrDefault("PHYSICAL",0L));
        report.put("onlineCount",byType.getOrDefault("ONLINE",0L));
        report.put("noShowRate",rate);
        report.put("revenue",revenue);
        report.put("topDoctors",topDoctors);
        report.put("ratings",ratings);
        return Map.of("todaySessions",todaySessions,"report",report);
    }
}
