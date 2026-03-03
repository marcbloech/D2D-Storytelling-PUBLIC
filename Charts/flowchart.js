// Charts/flowchart.js

function drawFlowchart(svgContainer, containerWidth, containerHeight) {
    // Clear previous SVG content
    svgContainer.selectAll("*").remove();

    // --- Flowchart Configuration ---
    // Calculate dimensions based on container size
    const nodeWidth = Math.min(160, containerWidth * 0.2); // Responsive width, max 160px
    const nodeHeight = Math.min(55, containerHeight * 0.09); // Responsive height
    const numRows = 6; // S1, S2, S4, S3(Unify), S5, S6
    const numCols = 3; // Maximum number of parallel tracks
    
    // Calculate spacings based on container size
    const verticalSpacing = (containerHeight * 0.8) / (numRows - 1);   // Use 80% of height
    const horizontalTrackSpacing = (containerWidth * 0.6) / (numCols - 1); // Use 60% of width
    const horizontalCenter = containerWidth / 2;

    // Calculate starting Y position with padding
    const verticalPadding = containerHeight * 0.1; // 10% padding top and bottom
    const totalFlowchartHeight = numRows * nodeHeight + (numRows - 1) * (verticalSpacing - nodeHeight);
    const startY = verticalPadding + nodeHeight / 2;

    // --- Flowchart Data: Diverging/Converging Structure ---
    const nodes = [
        // Row 1: Define Goal
        { id: 'S1', x: horizontalCenter, y: startY, label: 'Definition Projekt-Ziel' },

        // Row 2: Data Acquisition (Parallel)
        { id: 'S2a', x: horizontalCenter - horizontalTrackSpacing, y: startY + verticalSpacing, label: 'Scrape Coursera Data' },
        { id: 'S2b', x: horizontalCenter,                         y: startY + verticalSpacing, label: 'Scrape Kununu Data' },
        { id: 'S2c', x: horizontalCenter + horizontalTrackSpacing, y: startY + verticalSpacing, label: 'Scrape Jobs.ch Data' },

        // Row 3: Data Cleaning (Parallel)
        { id: 'S4a', x: horizontalCenter - horizontalTrackSpacing, y: startY + 2 * verticalSpacing, label: 'Clean Coursera Data' },
        { id: 'S4b', x: horizontalCenter,                         y: startY + 2 * verticalSpacing, label: 'Clean Kununu Data' },
        { id: 'S4c', x: horizontalCenter + horizontalTrackSpacing, y: startY + 2 * verticalSpacing, label: 'Clean Jobs.ch Data' },

        // Row 4: Data Unification/Classification (Parallel) - Applying WEF
        { id: 'S3a', x: horizontalCenter - horizontalTrackSpacing, y: startY + 3 * verticalSpacing, label: 'EDA (Coursera Insights)' },
        { id: 'S3b', x: horizontalCenter,                         y: startY + 3 * verticalSpacing, label: 'EDA (Kununu Insights)' },
        { id: 'S3c', x: horizontalCenter + horizontalTrackSpacing, y: startY + 3 * verticalSpacing, label: 'EDA (Jobs.ch Insights)' },

        // Row 5: Exploratory Data Analysis (Parallel)
        { id: 'S5a', x: horizontalCenter - horizontalTrackSpacing, y: startY + 4 * verticalSpacing, label: 'Gelernte Skills' },
        { id: 'S5b', x: horizontalCenter,                         y: startY + 4 * verticalSpacing, label: 'Vielbezahlte Jobs' },
        { id: 'S5c', x: horizontalCenter + horizontalTrackSpacing, y: startY + 4 * verticalSpacing, label: 'Gefragte Skills für Jobs' },

        // Row 6: Final Presentation (Converge)
        { id: 'S6', x: horizontalCenter, y: startY + 5 * verticalSpacing, label: 'Kombinierte Insights' }
    ];

    const links = [
        // Diverge from S1
        { source: 'S1', target: 'S2a' },
        { source: 'S1', target: 'S2b' },
        { source: 'S1', target: 'S2c' },

        // Parallel Track 1 (Coursera)
        { source: 'S2a', target: 'S4a' },
        { source: 'S4a', target: 'S3a' },
        { source: 'S3a', target: 'S5a' },

        // Parallel Track 2 (Kununu)
        { source: 'S2b', target: 'S4b' },
        { source: 'S4b', target: 'S3b' },
        { source: 'S3b', target: 'S5b' },

        // Parallel Track 3 (Jobs.ch)
        { source: 'S2c', target: 'S4c' },
        { source: 'S4c', target: 'S3c' },
        { source: 'S3c', target: 'S5c' },

        // Converge to S6
        { source: 'S5a', target: 'S6' },
        { source: 'S5b', target: 'S6' },
        { source: 'S5c', target: 'S6' }
    ];

    // Create a mapping from node ID to node data
    const nodeMap = new Map(nodes.map(node => [node.id, node]));

    // --- SVG Definitions for Arrowhead ---
    svgContainer.append("defs").append("marker")
        .attr("id", "arrowhead")
        .attr("viewBox", "-0 -5 10 10")
        .attr("refX", 8) // Position arrowhead slightly before the end point
        .attr("refY", 0)
        .attr("orient", "auto")
        .attr("markerWidth", 6)
        .attr("markerHeight", 6)
        .attr("xoverflow", "visible")
        .append("svg:path")
        .attr("d", "M 0,-5 L 10 ,0 L 0,5")
        .attr("fill", "#555")
        .style("stroke", "none");

    // --- Draw Links (Lines) ---
    const linkSelection = svgContainer.append("g")
        .attr("class", "links")
        .selectAll("line")
        .data(links)
        .enter()
        .append("line")
        // Adjust start/end points slightly for divergence/convergence
        .attr("x1", d => {
            const sourceNode = nodeMap.get(d.source);
            // If diverging from S1, keep centered. Otherwise, use node's x.
            return sourceNode.id === 'S1' ? sourceNode.x : sourceNode.x;
        })
        .attr("y1", d => nodeMap.get(d.source).y + nodeHeight / 2) // Start from bottom-center
        .attr("x2", d => {
            const targetNode = nodeMap.get(d.target);
            // If converging to S6, keep centered. Otherwise, use node's x.
            return targetNode.id === 'S6' ? targetNode.x : targetNode.x;
        })
        .attr("y2", d => nodeMap.get(d.target).y - nodeHeight / 2) // End at top-center
        .attr("stroke", "#555")
        .attr("stroke-width", 1.5)
        .attr("marker-end", "url(#arrowhead)")
        .style("opacity", 0);

    // --- Draw Nodes (Rectangles + Text) ---
    const nodeSelection = svgContainer.append("g")
        .attr("class", "nodes")
        .selectAll("g")
        .data(nodes)
        .enter()
        .append("g")
        .attr("transform", d => `translate(${d.x}, ${d.y})`)
        .style("opacity", 0);

    // Node rectangles
    nodeSelection.append("rect")
        .attr("x", -nodeWidth / 2)
        .attr("y", -nodeHeight / 2)
        .attr("width", nodeWidth)
        .attr("height", nodeHeight)
        .attr("fill", "lightblue")
        .attr("stroke", "#333")
        .attr("rx", 5)
        .attr("ry", 5);

    // Node labels with responsive font size
    nodeSelection.append("text")
        .attr("text-anchor", "middle")
        .attr("dominant-baseline", "central")
        .style("font-size", `${Math.max(8, Math.min(10, containerWidth * 0.012))}px`) // Responsive font size
        .style("font-family", "sans-serif")
        .attr("fill", "#111")
        // Basic attempt to split long labels manually if needed (add more tspans)
        // You might need to adjust dy for better spacing
        .each(function(d) {
            const lines = d.label.split('('); // Simple split heuristic
            const text = d3.select(this);
            text.text(null); // Clear existing text
            lines.forEach((line, i) => {
                let tspanText = line;
                if(i > 0) tspanText = '(' + tspanText; // Add back the parenthesis
                 // Adjust vertical offset for lines after the first
                const dy = i === 0 ? "-0.1em" : "1.1em";
                text.append("tspan")
                    .attr("x", 0)
                    .attr("dy", dy)
                    .text(tspanText.trim());
            });
        });


    // --- Add Transition ---
    // Define order for staggered animation (approximate flow)
    const animationOrder = [
        'S1', 'S2a', 'S2b', 'S2c', 'S4a', 'S4b', 'S4c',
        'S3a', 'S3b', 'S3c', 'S5a', 'S5b', 'S5c', 'S6'
    ];
    const idToIndex = new Map(animationOrder.map((id, i) => [id, i]));

    linkSelection.transition()
        .duration(600)
        .delay(d => {
            // Delay based on the source node's position in the flow
            const sourceIdx = idToIndex.get(d.source) ?? 0;
            return sourceIdx * 100; // Adjust timing
        })
        .style("opacity", 1);

    nodeSelection.transition()
        .duration(600)
        .delay(d => {
             // Delay based on the node's position in the flow
            const nodeIdx = idToIndex.get(d.id) ?? 0;
            return nodeIdx * 100 + 50; // Start nodes slightly after links
        })
        .style("opacity", 1);
}


// --- Example Usage ---
/*
const svg = d3.select("#flowchart-svg");
const svgWidth = parseInt(svg.style("width"));
const svgHeight = parseInt(svg.style("height"));
drawFlowchart(svg, svgWidth, svgHeight);

window.addEventListener("resize", () => {
    const newWidth = parseInt(svg.style("width"));
    const newHeight = parseInt(svg.style("height"));
    drawFlowchart(svg, newWidth, newHeight);
});
*/