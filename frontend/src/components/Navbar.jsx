
import { Link, NavLink } from "react-router-dom";

export default function Navbar() {
  return (
    <nav className="flex items-center justify-between px-8 py-5 border-b border-gray-200">
      <Link to="/" className="text-2xl font-bold text-orange-500">
        Twiggy
      </Link>

      <div className="flex items-center gap-8 text-sm font-medium">
        <NavLink to="/restaurants">Order Food</NavLink>
        <NavLink to="/group-orders">Group Orders</NavLink>
        <NavLink to="/mcp">MCP Playground</NavLink>
        <NavLink to="/genie">Genie AI</NavLink>
        <NavLink to="/orders">My Orders</NavLink>
        <NavLink to="/profile">Profile</NavLink>
        <Link to="/cart">Cart</Link>
      </div>
    </nav>
  );
}
