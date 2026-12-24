use super::{
    CampaignLogEntry, WdrProjectFile, CURRENT_WDR_SCHEMA_VERSION, MAX_CAMPAIGN_LOG_ENTRIES,
    MAX_WDR_FILE_BYTES,
};
use crate::physics::campaign::{CampaignState, KillSheetResult};
use crate::physics::completion::CompletionState;
use crate::physics::pvt::validate_pvt_model;
use serde_json::Value;

/// Validates a project ID strictly without silently rewriting invalid characters.
pub fn validate_project_id(raw: &str) -> Result<String, String> {
    if raw.is_empty() || raw.len() > 80 {
        return Err("Invalid projectId length".to_string());
    }
    if !raw
        .chars()
        .all(|c| c.is_ascii_alphanumeric() || c == '-' || c == '_')
    {
        return Err("Invalid characters in projectId".to_string());
    }
    Ok(raw.to_string())
}

fn is_valid_utc_timestamp(raw: &str) -> bool {
    if raw.len() < 20 || raw.len() > 35 {
        return false;
    }
    let body = if let Some(stripped) = raw.strip_suffix('Z') {
        stripped
    } else if let Some(stripped) = raw.strip_suffix("+00:00") {
        stripped
    } else {
        return false;
    };
    let bytes = body.as_bytes();
    if bytes.len() < 19 {
        return false;
    }
    if bytes[4] != b'-'
        || bytes[7] != b'-'
        || bytes[10] != b'T'
        || bytes[13] != b':'
        || bytes[16] != b':'
    {
        return false;
    }
    let parse_u32 = |s: &str| s.parse::<u32>().ok();
    let Some(year) = parse_u32(&body[0..4]) else { return false; };
    let Some(month) = parse_u32(&body[5..7]) else { return false; };
    let Some(day) = parse_u32(&body[8..10]) else { return false; };
    let Some(hour) = parse_u32(&body[11..13]) else { return false; };
    let Some(min) = parse_u32(&body[14..16]) else { return false; };
    let Some(sec) = parse_u32(&body[17..19]) else { return false; };
    if !(1970..=2100).contains(&year)
        || !(1..=12).contains(&month)
        || !(1..=31).contains(&day)
        || hour > 23
        || min > 59
        || sec > 59
    {
        return false;
    }
    if body.len() > 19 {
        let frac = &body[19..];
        if !frac.starts_with('.') || frac.len() < 2 || frac.len() > 10 {
            return false;
        }
        if !frac[1..].bytes().all(|b| b.is_ascii_digit()) {
            return false;
        }
    }
    true
}

fn check_range(val: f64, min: f64, max: f64, field: &str) -> Result<(), String> {
    if !val.is_finite() || val < min || val > max {
        return Err(format!("Field '{field}' out of valid physical range"));
    }
    Ok(())
}

fn validate_opt_len(opt: &Option<String>, max_len: usize, field: &str) -> Result<(), String> {
    if let Some(s) = opt {
        if s.len() > max_len {
            return Err(format!("Field '{field}' exceeds max length ({max_len})"));
        }
    }
    Ok(())
}

fn validate_campaign_state(c: &CampaignState) -> Result<(), String> {
    check_range(c.tvd_m, 0.0, 10_000.0, "tvd_m")?;
    check_range(c.bit_depth_m, 0.0, c.tvd_m + 50.0, "bit_depth_m")?;
    check_range(c.next_casing_depth_m, 0.0, 10_000.0, "next_casing_depth_m")?;
    check_range(c.last_casing_shoe_m, 0.0, 10_000.0, "last_casing_shoe_m")?;
    check_range(c.lot_completed_for_shoe_m, -10.0, 10_000.0, "lot_completed_for_shoe_m")?;
    check_range(c.rig_time_hrs, 0.0, 100_000.0, "rig_time_hrs")?;
    check_range(c.bit_hours, 0.0, 100_000.0, "bit_hours")?;
    check_range(c.bit_health_pct, 0.0, 100.0, "bit_health_pct")?;
    check_range(c.pipe_fatigue_pct, 0.0, 100.0, "pipe_fatigue_pct")?;
    check_range(c.mud_weight_sg, 0.5, 3.5, "mud_weight_sg")?;
    check_range(c.flow_in_lpm, 0.0, 10_000.0, "flow_in_lpm")?;
    check_range(c.flow_out_lpm, 0.0, 20_000.0, "flow_out_lpm")?;
    check_range(c.flow_out_pct, 0.0, 500.0, "flow_out_pct")?;
    check_range(c.wob_tons, 0.0, 100.0, "wob_tons")?;
    check_range(c.rpm, 0.0, 500.0, "rpm")?;
    check_range(c.pv_cp, 0.0, 200.0, "pv_cp")?;
    check_range(c.yp_lb_100ft2, 0.0, 200.0, "yp_lb_100ft2")?;
    check_range(c.hole_diameter_in, 1.0, 48.0, "hole_diameter_in")?;
    check_range(c.pipe_od_in, 1.0, 20.0, "pipe_od_in")?;
    check_range(c.pipe_id_in, 0.5, c.pipe_od_in, "pipe_id_in")?;
    check_range(c.tripping_speed_m_min, 0.0, 200.0, "tripping_speed_m_min")?;
    check_range(c.swab_surge_bar, -500.0, 500.0, "swab_surge_bar")?;
    check_range(c.bhp_bar, 0.0, 3_000.0, "bhp_bar")?;
    check_range(c.lot_emw_sg, 0.5, 4.0, "lot_emw_sg")?;
    check_range(c.maasp_bar, 0.0, 2_000.0, "maasp_bar")?;
    check_range(c.lot_volume_pumped_l, 0.0, 100_000.0, "lot_volume_pumped_l")?;
    check_range(c.influx_volume_m3, 0.0, 500.0, "influx_volume_m3")?;
    check_range(c.gas_top_depth_m, 0.0, 10_000.0, "gas_top_depth_m")?;
    check_range(c.pit_gain_m3, 0.0, 500.0, "pit_gain_m3")?;
    check_range(c.gas_units_ppm, 0.0, 1_000_000.0, "gas_units_ppm")?;
    check_range(c.sidpp_bar, 0.0, 2_000.0, "sidpp_bar")?;
    check_range(c.sicp_bar, 0.0, 2_000.0, "sicp_bar")?;
    check_range(c.next_connection_at_m, 0.0, 10_000.0, "next_connection_at_m")?;
    check_range(c.connection_timer_sec, 0.0, 3_600.0, "connection_timer_sec")?;
    check_range(c.kick_open_seconds, 0.0, 86_400.0, "kick_open_seconds")?;

    validate_opt_len(&c.guided_hint_en, 512, "guided_hint_en")?;
    validate_opt_len(&c.guided_hint_ar, 512, "guided_hint_ar")?;
    validate_opt_len(&c.blowout_reason_en, 512, "blowout_reason_en")?;
    validate_opt_len(&c.blowout_reason_ar, 512, "blowout_reason_ar")?;
    Ok(())
}

fn validate_campaign_log(entries: &[CampaignLogEntry]) -> Result<(), String> {
    if entries.len() > MAX_CAMPAIGN_LOG_ENTRIES {
        return Err(format!(
            "campaignLog exceeds max entries ({MAX_CAMPAIGN_LOG_ENTRIES})"
        ));
    }
    for entry in entries {
        if !entry.id.is_finite() {
            return Err("Invalid campaignLog id".to_string());
        }
        check_range(entry.time_sec, 0.0, 1_000_000.0, "campaignLog.timeSec")?;
        check_range(entry.depth_m, 0.0, 10_000.0, "campaignLog.depthM")?;
        if entry.title.len() > 160 || entry.detail.len() > 512 {
            return Err("campaignLog entry string exceeds max length".to_string());
        }
    }
    Ok(())
}

fn validate_kill_sheet(ks: &KillSheetResult) -> Result<(), String> {
    check_range(ks.current_mw_sg, 0.5, 3.5, "killSheet.current_mw_sg")?;
    check_range(ks.kill_mud_weight_sg, 0.5, 4.0, "killSheet.kill_mud_weight_sg")?;
    check_range(ks.slow_pump_pressure_bar, 0.0, 1_000.0, "killSheet.slow_pump_pressure_bar")?;
    check_range(ks.icp_bar, 0.0, 2_000.0, "killSheet.icp_bar")?;
    check_range(ks.fcp_bar, 0.0, 2_000.0, "killSheet.fcp_bar")?;
    Ok(())
}

fn validate_completion_state(c: &CompletionState) -> Result<(), String> {
    check_range(c.well_profile.target_depth_m, 1.0, 20_000.0, "well_profile.target_depth_m")?;
    check_range(
        c.well_profile.reservoir_pressure_bar,
        0.0,
        3_000.0,
        "well_profile.reservoir_pressure_bar",
    )?;
    check_range(
        c.well_profile.productivity_index_m3_d_bar,
        0.0,
        500.0,
        "well_profile.productivity_index_m3_d_bar",
    )?;
    check_range(c.well_profile.casing_id_mm, 10.0, 1_000.0, "well_profile.casing_id_mm")?;
    if c.string_items.len() > 100 {
        return Err("completion string_items exceeds max count (100)".to_string());
    }
    for item in &c.string_items {
        if item.id.len() > 128 {
            return Err("Invalid completion string item id length".to_string());
        }
        if item.model_key.is_empty() || item.model_key.len() > 64 {
            return Err("Invalid completion string item model_key".to_string());
        }
        validate_opt_len(&item.variant, 32, "string_items.variant")?;
        check_range(item.depth_m, 0.0, 20_000.0, "string_items.depth_m")?;
        check_range(item.od_mm, 0.0, 2_000.0, "string_items.od_mm")?;
    }
    validate_opt_len(&c.selected_tubing_size, 32, "selected_tubing_size")?;
    check_range(c.choke_opening_pct, 0.0, 100.0, "choke_opening_pct")?;
    check_range(
        c.gas_lift_rate_setpoint_m3_d,
        0.0,
        100_000.0,
        "gas_lift_rate_setpoint_m3_d",
    )?;
    check_range(c.elapsed_time_sec, 0.0, 100_000_000.0, "elapsed_time_sec")?;
    check_range(c.cumulative_oil_m3, 0.0, 100_000_000.0, "cumulative_oil_m3")?;
    validate_opt_len(&c.failure_reason, 512, "failure_reason")?;
    Ok(())
}

/// Validates a full `.wdr` JSON string against schema v1, strict serde types,
/// physical ranges, bounded lengths, and UTC timestamps.
pub fn validate_wdr_payload(content: &str) -> Result<(), String> {
    if content.len() > MAX_WDR_FILE_BYTES {
        return Err(format!(
            "Payload exceeds maximum .wdr file size ({MAX_WDR_FILE_BYTES} bytes)"
        ));
    }

    let raw_val: Value =
        serde_json::from_str(content).map_err(|e| format!("Invalid JSON payload: {e}"))?;
    let obj = raw_val
        .as_object()
        .ok_or_else(|| "Root .wdr value must be a JSON object".to_string())?;
    if obj.get("format").and_then(Value::as_str) != Some("wdr") {
        return Err("Invalid .wdr format marker".to_string());
    }
    let version = obj
        .get("schemaVersion")
        .and_then(Value::as_i64)
        .ok_or_else(|| "Missing numeric schemaVersion".to_string())?;
    if version < 1 {
        return Err("Invalid schemaVersion (< 1)".to_string());
    }
    if version > CURRENT_WDR_SCHEMA_VERSION {
        return Err(format!(
            "Unsupported future schemaVersion ({version}); refusing to load or overwrite"
        ));
    }

    let parsed: WdrProjectFile = serde_json::from_value(raw_val)
        .map_err(|e| format!("Strict .wdr schema validation failed: {e}"))?;

    if parsed.format != "wdr" || parsed.schema_version != CURRENT_WDR_SCHEMA_VERSION {
        return Err("Invalid .wdr header".to_string());
    }
    validate_project_id(&parsed.project_id)?;

    let trimmed_name = parsed.name.trim();
    if trimmed_name.is_empty() || trimmed_name.len() > 120 {
        return Err("Invalid project name length".to_string());
    }
    if !is_valid_utc_timestamp(&parsed.created_at) || !is_valid_utc_timestamp(&parsed.updated_at) {
        return Err("Invalid UTC timestamp in .wdr metadata".to_string());
    }
    let trimmed_profile = parsed.well.profile_id.trim();
    if trimmed_profile.is_empty() || trimmed_profile.len() > 80 {
        return Err("Invalid well.profileId".to_string());
    }
    check_range(parsed.well.target_depth_m, 1.0, 20_000.0, "well.targetDepthM")?;

    if let Some(ref pvt) = parsed.pvt_fluid {
        validate_pvt_model(pvt)?;
    }

    if let Some(ref d) = parsed.modules.well_drilling {
        validate_campaign_state(&d.campaign_state)?;
        validate_campaign_log(&d.campaign_log)?;
        check_range(d.hazard_count, 0.0, 100_000.0, "hazardCount")?;
        check_range(d.mitigated_count, 0.0, 100_000.0, "mitigatedCount")?;
        check_range(d.bit_swap_count, 0.0, 100_000.0, "bitSwapCount")?;
        check_range(d.target_mw_sg, 0.5, 3.5, "targetMwSg")?;
        check_range(d.total_strokes, 0.0, 100_000_000.0, "totalStrokes")?;
        check_range(d.auto_build_elapsed_sec, 0.0, 10_000_000.0, "autoBuildElapsedSec")?;
    }

    if let Some(ref wc) = parsed.modules.well_control {
        validate_campaign_state(&wc.campaign_state)?;
        validate_campaign_log(&wc.campaign_log)?;
        if let Some(ref ks) = wc.kill_sheet {
            validate_kill_sheet(ks)?;
        }
        check_range(wc.target_mw_sg, 0.5, 3.5, "targetMwSg")?;
        check_range(wc.choke_opening_pct, 0.0, 100.0, "chokeOpeningPct")?;
        check_range(wc.total_strokes, 0.0, 100_000_000.0, "totalStrokes")?;
        check_range(wc.response_penalty, 0.0, 1_000.0, "responsePenalty")?;
    }

    for (key, opt_val) in [
        ("well-testing", &parsed.modules.well_testing),
        ("reservoir-sim", &parsed.modules.reservoir_sim),
    ] {
        if let Some(v) = opt_val {
            if !v.is_object() {
                return Err(format!("Placeholder module '{key}' must be an object or null"));
            }
        }
    }

    if let Some(ref wc_comp) = parsed.modules.well_completion {
        validate_completion_state(&wc_comp.completion_state)?;
    }

    Ok(())
}
