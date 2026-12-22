
// Normalize role values returned by the API or stored after login.
// Supports common string and object-shaped role responses.
export function isAdminRole(value) {
    let role = value;

    if (role && typeof role === "object") {
        role =
            role.roleName ??
            role.name ??
            role.role ??
            role.value ??
            "";
    }

    if (Array.isArray(role)) {
        return role.some(isAdminRole);
    }

    const normalized = String(role ?? "")
        .trim()
        .toLowerCase()
        .replace(/[_-]+/g, " ");

    return normalized === "admin" ||
        normalized === "administrator" ||
        normalized === "admin role";
}
