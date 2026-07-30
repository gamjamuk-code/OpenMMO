use serde::{Deserialize, Serialize};
use std::fmt;

pub const SAVE_SCHEMA_VERSION: u32 = 1;
pub const MAX_COMPANIONS: u8 = 3;

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum GameMode {
    Multiplayer,
    Solo,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum Difficulty {
    Relaxed,
    Normal,
    Adventurous,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct SoloConfig {
    pub save_slot: String,
    pub world_seed: u64,
    pub difficulty: Difficulty,
    pub max_companions: u8,
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub enum ConfigError {
    EmptySaveSlot,
    InvalidCompanionCount(u8),
}

impl SoloConfig {
    pub fn validate(&self) -> Result<(), ConfigError> {
        if self.save_slot.trim().is_empty() {
            return Err(ConfigError::EmptySaveSlot);
        }
        if self.max_companions == 0 || self.max_companions > MAX_COMPANIONS {
            return Err(ConfigError::InvalidCompanionCount(self.max_companions));
        }
        Ok(())
    }
}

impl fmt::Display for ConfigError {
    fn fmt(&self, formatter: &mut fmt::Formatter<'_>) -> fmt::Result {
        match self {
            Self::EmptySaveSlot => formatter.write_str("save slot cannot be empty"),
            Self::InvalidCompanionCount(count) => {
                write!(
                    formatter,
                    "companion count {count} must be between 1 and {MAX_COMPANIONS}"
                )
            }
        }
    }
}

impl std::error::Error for ConfigError {}

#[cfg(test)]
mod tests {
    use super::*;

    fn config() -> SoloConfig {
        SoloConfig {
            save_slot: "slot-1".to_owned(),
            world_seed: 42,
            difficulty: Difficulty::Normal,
            max_companions: 2,
        }
    }

    #[test]
    fn accepts_a_valid_solo_config() {
        assert_eq!(config().validate(), Ok(()));
    }

    #[test]
    fn rejects_an_empty_save_slot() {
        let mut config = config();
        config.save_slot = " ".to_owned();
        assert_eq!(config.validate(), Err(ConfigError::EmptySaveSlot));
    }

    #[test]
    fn rejects_out_of_range_companion_counts() {
        let mut config = config();
        config.max_companions = MAX_COMPANIONS + 1;
        assert_eq!(
            config.validate(),
            Err(ConfigError::InvalidCompanionCount(MAX_COMPANIONS + 1))
        );
    }
}
