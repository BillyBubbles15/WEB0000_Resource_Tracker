import React from 'react';
import L1Navbar from './L1Navbar';

const L1Layout = ({ children, activePage }) => {
    return (
        <>
            <L1Navbar activePage={activePage} />
            <div>
                {children}
            </div>
        </>
    );
};

export default L1Layout;