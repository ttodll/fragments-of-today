import { NavLink } from "react-router-dom";
import styles from "./SiteNav.module.css";

type SiteNavProps = {
  context?: string;
};

type NavItem = {
  label: string;
  to: string;
};

type NavGroup = {
  label: string;
  items: NavItem[];
};

const groups: NavGroup[] = [
  {
    label: "My Memories",
    items: [
      { label: "Library", to: "/library" },
      { label: "Upload", to: "/upload" },
      { label: "Search", to: "/search" },
      { label: "Calendar", to: "/calendar" },
      { label: "Tags", to: "/tags" },
    ],
  },
  {
    label: "Share",
    items: [
      { label: "Explore", to: "/community" },
      { label: "Friend Feed", to: "/friends-feed" },
      { label: "Friends", to: "/friends" },
      { label: "Notifications", to: "/notifications" },
    ],
  },
  {
    label: "Account",
    items: [{ label: "Account Settings", to: "/account" }],
  },
];

export default function SiteNav(_props: SiteNavProps) {
  function handleLogout() {
    localStorage.clear();
    sessionStorage.clear();

    document.cookie.split(";").forEach((cookie) => {
      const eqPos = cookie.indexOf("=");
      const name = eqPos > -1 ? cookie.substr(0, eqPos).trim() : cookie.trim();

      if (name) {
        document.cookie =
          name + "=;expires=Thu, 01 Jan 1970 00:00:00 GMT;path=/";
      }
    });

    window.location.replace("/login");
  }

  return (
    <nav className={styles.nav}>
      {groups.map((group) => (
        <details key={group.label} className={styles.group}>
          <summary className={styles.groupTitle}>{group.label}</summary>

          <div className={styles.dropdown}>
            {group.items.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={(event) => {
                  const details = event.currentTarget.closest("details");
                  if (details) {
                    details.removeAttribute("open");
                  }
                }}
                className={({ isActive }) =>
                  `${styles.link} ${isActive ? styles.linkActive : ""}`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </div>
        </details>
      ))}

      <button
        type="button"
        className={styles.logoutButton}
        onClick={handleLogout}
      >
        Logout
      </button>
    </nav>
  );
}
