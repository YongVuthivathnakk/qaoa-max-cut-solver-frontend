import React from "react";

const Header: React.FunctionComponent = () => {
    return(
        <div>
            <h1 className="text-xl font-bold text-foreground">QAOA Max-Cut Solver</h1>
            <p className="text-sm text-muted-foreground mt-0.5">QAOA vs Goemans-Williamson on Max-Cut, ideal and noisy</p>
        </div>
    )
}

export default Header;