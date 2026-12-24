use super::*;
use crate::physics::pvt::presets::saharan_blend_preset;

fn valid_sample_wdr_json(schema_version: i64, project_id: &str, tvd_m: f64) -> String {
    let state = CampaignState {
        tvd_m,
        bit_depth_m: tvd_m,
        ..CampaignState::default()
    };
    let state_json = serde_json::to_string(&state).unwrap();
    format!(
        r#"{{
  "format": "wdr",
  "schemaVersion": {schema_version},
  "projectId": "{project_id}",
  "name": "Hassi Test Well",
  "createdAt": "2026-12-20T12:00:00.000Z",
  "updatedAt": "2026-12-20T12:00:00.000Z",
  "workspace": {{
    "activeModule": "well-drilling",
    "unitSystem": "metric"
  }},
  "well": {{
    "profileId": "hassi-messaoud-vertical",
    "targetDepthM": 3500
  }},
  "modules": {{
    "well-drilling": {{
      "campaignState": {state_json},
      "campaignLog": [],
      "hazardCount": 0,
      "mitigatedCount": 0,
      "bitSwapCount": 0,
      "targetMwSg": 1.08,
      "totalStrokes": 0,
      "autoBuildElapsedSec": 0
    }},
    "well-control": null,
    "well-completion": null,
    "well-testing": null,
    "reservoir-sim": null
  }}
}}"#
    )
}

#[test]
fn sanitize_id_blocks_path_traversal_without_rewriting() {
    assert!(validate_project_id("../secret").is_err());
    assert!(validate_project_id("dir/file").is_err());
    assert!(validate_project_id("dir\\file").is_err());
    assert!(validate_project_id("bad id with spaces").is_err());
    assert!(validate_project_id("").is_err());
    assert_eq!(
        validate_project_id("seeded-hassi_2350").unwrap(),
        "seeded-hassi_2350"
    );
}

#[test]
fn validate_wdr_rejects_future_schema() {
    let future = valid_sample_wdr_json(2, "future-proj-01", 50.0);
    let err = validate_wdr_payload(&future).unwrap_err();
    assert!(err.contains("future"));
}

#[test]
fn validate_wdr_rejects_invalid_format() {
    let bad = valid_sample_wdr_json(1, "proj-01", 50.0).replace(r#""wdr""#, r#""other""#);
    assert!(validate_wdr_payload(&bad).is_err());
}

#[test]
fn validate_wdr_rejects_missing_or_invalid_campaign_state_fields() {
    let missing_tvd = valid_sample_wdr_json(1, "proj-01", 50.0).replace(r#""tvd_m":50.0,"#, "");
    assert!(validate_wdr_payload(&missing_tvd).is_err());

    let invalid_mw = valid_sample_wdr_json(1, "proj-01", 50.0)
        .replace(r#""mud_weight_sg":1.08"#, r#""mud_weight_sg":-1.0"#);
    assert!(validate_wdr_payload(&invalid_mw).is_err());

    let invalid_ts = valid_sample_wdr_json(1, "proj-01", 50.0)
        .replace("2026-12-20T12:00:00.000Z", "not-a-timestamp");
    assert!(validate_wdr_payload(&invalid_ts).is_err());
}

#[test]
fn validate_wdr_accepts_strict_v1_payload() {
    let ok = valid_sample_wdr_json(1, "proj-01", 1250.0);
    assert!(validate_wdr_payload(&ok).is_ok());
}

#[test]
fn atomic_write_overwrites_existing_file_twice_and_protects_future_schema() {
    let temp_dir = std::env::temp_dir().join(format!("wdr_atomic_test_{}", std::process::id()));
    let _ = fs::remove_dir_all(&temp_dir);
    fs::create_dir_all(&temp_dir).unwrap();
    let target = temp_dir.join("test_well.wdr");

    let first = valid_sample_wdr_json(1, "proj-01", 500.0);
    validate_wdr_payload(&first).unwrap();
    atomic_write_wdr_file(&target, &first).unwrap();
    assert!(read_and_validate_wdr_file(&target).unwrap().contains("500.0"));

    let second = valid_sample_wdr_json(1, "proj-01", 1500.0);
    validate_wdr_payload(&second).unwrap();
    atomic_write_wdr_file(&target, &second).unwrap();
    assert!(read_and_validate_wdr_file(&target).unwrap().contains("1500.0"));

    let future = valid_sample_wdr_json(2, "proj-01", 1500.0);
    fs::write(&target, future.as_bytes()).unwrap();
    let err = atomic_write_wdr_file(&target, &second).unwrap_err();
    assert!(err.contains("future schemaVersion"));

    let _ = fs::remove_dir_all(&temp_dir);
}

#[test]
fn normalize_wdr_path_rejects_traversal_relative_and_non_wdr_extensions() {
    let temp_dir = std::env::temp_dir().join(format!("wdr_norm_test_{}", std::process::id()));
    let _ = fs::remove_dir_all(&temp_dir);
    fs::create_dir_all(&temp_dir).unwrap();

    assert!(normalize_wdr_path(Path::new("project.wdr")).is_err());
    assert!(normalize_wdr_path(Path::new("sub/project.wdr")).is_err());

    let traversal = temp_dir.join("..").join("escape.wdr");
    assert!(normalize_wdr_path(&traversal).is_err());

    assert!(normalize_wdr_path(&temp_dir.join("project.json")).is_err());
    assert!(normalize_wdr_path(&temp_dir.join("secret.txt")).is_err());
    assert!(normalize_wdr_path(&temp_dir.join("noext")).is_err());
    assert!(normalize_wdr_path(&temp_dir.join("project.wdr.bak")).is_err());

    assert!(normalize_wdr_path(&temp_dir.join("valid.wdr")).is_ok());
    assert!(normalize_wdr_path(&temp_dir.join("VALID.WDR")).is_ok());

    let _ = fs::remove_dir_all(&temp_dir);
}

#[test]
fn authorized_paths_rejects_unauthorized_and_allows_authorized_wdr() {
    let temp_dir = std::env::temp_dir().join(format!("wdr_auth_test_{}", std::process::id()));
    let _ = fs::remove_dir_all(&temp_dir);
    fs::create_dir_all(&temp_dir).unwrap();

    let target = temp_dir.join("authorized_well.wdr");
    let target_str = target.to_string_lossy().into_owned();
    let payload = valid_sample_wdr_json(1, "auth-proj-01", 900.0);

    let auth = AuthorizedPaths::default();

    let save_err = save_wdr_to_authorized_path(&auth, &target_str, &payload).unwrap_err();
    assert!(save_err.contains("Unauthorized"));

    fs::write(&target, payload.as_bytes()).unwrap();
    let load_err = load_wdr_from_authorized_path(&auth, &target_str).unwrap_err();
    assert!(load_err.contains("Unauthorized"));

    let norm = auth.authorize(&target).unwrap();
    let saved = save_wdr_to_authorized_path(&auth, &norm.to_string_lossy(), &payload).unwrap();
    assert!(saved.ends_with("authorized_well.wdr"));
    let loaded = load_wdr_from_authorized_path(&auth, &target_str).unwrap();
    assert!(loaded.contains("auth-proj-01"));

    let _ = fs::remove_dir_all(&temp_dir);
}

#[test]
fn validate_wdr_accepts_populated_well_completion_and_rejects_invalid() {
    use crate::physics::completion::{
        init_completion_state, CompletionScenarioId, CompletionSlotType, CompletionStringItem,
    };

    let mut comp = init_completion_state(CompletionScenarioId::NaturalFlow, None);
    comp.string_items.push(CompletionStringItem {
        id: "wh-1".to_string(),
        slot: CompletionSlotType::WellheadTree,
        model_key: "xmas_tree".to_string(),
        variant: None,
        depth_m: 0.0,
        od_mm: 346.0,
    });
    let comp_json = serde_json::to_string(&comp).unwrap();

    let base = valid_sample_wdr_json(1, "comp-proj-01", 3500.0);
    let populated = base.replace(
        r#""well-completion": null"#,
        &format!(
            r#""well-completion": {{ "completionState": {comp_json}, "lastOutput": null, "importedFromDrilling": true }}"#
        ),
    );
    assert!(validate_wdr_payload(&populated).is_ok());

    let invalid_choke =
        populated.replace(r#""choke_opening_pct":50.0"#, r#""choke_opening_pct":150.0"#);
    assert!(validate_wdr_payload(&invalid_choke).is_err());
}

#[test]
fn round_trips_wdr_with_and_without_pvt_fluid() {
    let temp_dir = std::env::temp_dir().join(format!(
        "wdr_pvt_roundtrip_{}_{:?}",
        std::process::id(),
        std::thread::current().id()
    ));
    let _ = fs::remove_dir_all(&temp_dir);
    fs::create_dir_all(&temp_dir).unwrap();

    // 1. Legacy .wdr without pvtFluid must still parse and validate cleanly
    let legacy_json = valid_sample_wdr_json(1, "legacy-no-pvt", 1800.0);
    assert!(validate_wdr_payload(&legacy_json).is_ok());
    let legacy_parsed: WdrProjectFile = serde_json::from_str(&legacy_json).unwrap();
    assert!(legacy_parsed.pvt_fluid.is_none());

    // 2. .wdr with pvtFluid must round-trip accurately
    let pvt = saharan_blend_preset();
    let pvt_json = serde_json::to_string(&pvt).unwrap();
    let with_pvt = legacy_json.replace(
        r#""modules": {"#,
        &format!(r#""pvtFluid": {pvt_json}, "modules": {{"#),
    );
    assert!(validate_wdr_payload(&with_pvt).is_ok());

    let target = temp_dir.join("with_pvt.wdr");
    atomic_write_wdr_file(&target, &with_pvt).unwrap();
    let loaded = read_and_validate_wdr_file(&target).unwrap();
    let restored: WdrProjectFile = serde_json::from_str(&loaded).unwrap();
    let restored_pvt = restored.pvt_fluid.expect("pvtFluid should be restored");
    assert_eq!(restored_pvt.id, "saharan_blend");
    assert!((restored_pvt.api_gravity - 45.0).abs() < 1e-6);

    // 3. Invalid pvtFluid out-of-range API gravity must be rejected
    let bad_pvt = with_pvt.replace(r#""api_gravity":45.0"#, r#""api_gravity":120.0"#);
    assert!(validate_wdr_payload(&bad_pvt).is_err());

    let _ = fs::remove_dir_all(&temp_dir);
}

#[test]
fn startup_wdr_arg_handles_quoted_paths_and_authorizes_valid_file() {
    let temp_dir = std::env::temp_dir().join(format!(
        "wdr_startup_test_{}_{:?}",
        std::process::id(),
        std::thread::current().id()
    ));
    let _ = fs::remove_dir_all(&temp_dir);
    fs::create_dir_all(&temp_dir).unwrap();

    let file = temp_dir.join("launch_me.wdr");
    fs::write(&file, valid_sample_wdr_json(1, "startup-01", 600.0)).unwrap();

    let quoted_arg = format!("\"{}\"", file.to_string_lossy());
    let auth = AuthorizedPaths::default();
    let startup = StartupFileState::default();

    register_startup_wdr_path(
        ["well-drilling.exe", "--flag", &quoted_arg],
        &auth,
        &startup,
    );

    let consumed = startup.0.lock().unwrap().take();
    assert!(consumed.is_some());
    let consumed_path = consumed.unwrap();
    assert!(auth.is_authorized(Path::new(&consumed_path)).is_ok());
    assert!(startup.0.lock().unwrap().is_none());

    let _ = fs::remove_dir_all(&temp_dir);
}
