erDiagram
    HOST_DETAIL {
        string hostid    PK "主机ID"
        string hostname     "主机名"
        string owner        "负责人"
        string model        "型号"
        string location1    "机房位置1"
        string location2    "机柜位置2"
    }

    MOD_DETAIL {
        string mod      PK "指标名"
        string type        "disk / pref"
        string desc        "指标描述"
        string unit        "单位"
        string tag         "指标分组"
    }

    DISK_TSAR {
        bigint ts          "时间戳"
        string hostid      FK "主机ID"
        string type        "disk"
        string mod         FK "指标名"
        double value       "指标值"
        string tag         "指标分组"
    }

    PREF_TSAR {
        bigint ts          "时间戳"
        string hostid      FK "主机ID"
        string type        "pref"
        string mod         FK "指标名"
        double value       "指标值"
        string tag         "指标分组"
    }

    HOST_DETAIL  ||--o{ DISK_TSAR : "hostid 1:N"
    HOST_DETAIL  ||--o{ PREF_TSAR : "hostid 1:N"
    MOD_DETAIL   ||--o{ DISK_TSAR : "mod(=disk) 1:N"
    MOD_DETAIL   ||--o{ PREF_TSAR : "mod(=pref) 1:N"
    MOD_DETAIL   |o--o| DISK_TSAR : "type=disk 对应"
    MOD_DETAIL   |o--o| PREF_TSAR : "type=pref 对应"
