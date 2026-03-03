let treemapInitialized = false;
let treemapData = null;

function drawTreemap(svgContainer, width, height, data) {
    // Store data for future highlight operations
    treemapData = data;
    
    // If already initialized, just update highlights
    if (treemapInitialized && svgContainer.select(".treemap-container").size() > 0) {
        resetTreemapHighlighting(svgContainer);
        return;
    }
    
    // Clear the SVG first
    clearSVG(svgContainer);
    treemapInitialized = true;
    
    // Set up dimensions
    const margin = {top: 40, right: 200, bottom: 40, left: 40};
    const chartWidth = width - margin.left - margin.right;
    const chartHeight = height - margin.top - margin.bottom;

    // Create chart group with a class for easier selection later
    const chartG = svgContainer.append("g")
        .attr("class", "treemap-container")
        .attr("transform", `translate(${margin.left},${margin.top})`);

    // Add title
    chartG.append("text")
        .attr("class", "chart-title")
        .attr("x", chartWidth / 2)
        .attr("y", -20)
        .attr("text-anchor", "middle")
        .attr("font-size", "16px")
        .attr("font-weight", "bold")
        .text("Stellenausschreibungen nach Branchen");

    // Transform the data for d3.treemap
    // The data comes as an array with a single object, so we need to convert it into a hierarchical structure
    const treeData = {
        name: "Stellenausschreibungen",
        children: []
    };

    // Get the first (and only) object from the array
    const industries = data[0];

    // Add each industry as a child
    for (const [industry, count] of Object.entries(industries)) {
        treeData.children.push({
            name: industry,
            value: count
        });
    }

    // Create a color scale
    const color = d3.scaleOrdinal()
        .domain(Object.keys(industries))
        .range(d3.schemeCategory10);

    // Set up the treemap layout
    const treemap = d3.treemap()
        .size([chartWidth, chartHeight])
        .padding(2)
        .round(true);

    // Generate the treemap data
    const root = d3.hierarchy(treeData)
        .sum(d => d.value)
        .sort((a, b) => b.value - a.value);
    
    treemap(root);

    // Create the treemap cells
    const cells = chartG.selectAll("g")
        .data(root.leaves())
        .enter().append("g")
        .attr("transform", d => `translate(${d.x0},${d.y0})`)
        .attr("class", "treemap-cell");

    // Add rectangles
    cells.append("rect")
        .attr("width", d => d.x1 - d.x0)
        .attr("height", d => d.y1 - d.y0)
        .attr("fill", d => color(d.data.name))
        .attr("opacity", 0)
        .transition()
        .duration(800)
        .attr("opacity", 0.8);

    // Add text labels - industry name
    cells.append("text")
        .attr("class", "cell-label-name")
        .attr("x", 5)
        .attr("y", 15)
        .text(d => {
            // Calculate how much text can fit based on the rectangle width
            const availableWidth = d.x1 - d.x0 - 10; // 5px padding on each side
            const avgCharWidth = 6; // Approximate width of a character in pixels
            const maxChars = Math.max(1, Math.floor(availableWidth / avgCharWidth));
            
            // Truncate text if necessary
            return d.data.name.length > maxChars ? 
                d.data.name.substring(0, maxChars - 3) + "..." : 
                d.data.name;
        })
        .attr("font-size", "11px")
        .attr("fill", "white")
        .attr("opacity", 0)
        .transition()
        .duration(800)
        .delay(400)
        .attr("opacity", 1);

    // Add text labels - count value
    cells.append("text")
        .attr("class", "cell-label-value")
        .attr("x", 5)
        .attr("y", 30)
        .text(d => d.value)
        .attr("font-size", "11px")
        .attr("fill", "white")
        .attr("opacity", 0)
        .transition()
        .duration(800)
        .delay(600)
        .attr("opacity", 1);

    // Add tooltip functionality
    const tooltip = d3.select("body").select(".tooltip");
    if (tooltip.empty()) {
        d3.select("body").append("div")
            .attr("class", "tooltip")
            .style("opacity", 0);
    }

    // Add interaction for cells - D3v4 compatible
    cells.on("mouseover", function(d) {
            const tooltip = d3.select(".tooltip");
            tooltip.transition().duration(200).style("opacity", 1);
            tooltip.html(`
                <strong>${d.data.name}</strong><br/>
                Stellenausschreibungen: ${d.value} (${(d.value / d3.sum(root.leaves(), d => d.value) * 100).toFixed(1)}%)
            `)
                .style("left", (d3.event.pageX + 10) + "px")
                .style("top", (d3.event.pageY - 28) + "px");
            
            // Highlight the cell
            d3.select(this).select("rect")
                .transition().duration(200)
                .attr("opacity", 1);
        })
        .on("mouseout", function() {
            const tooltip = d3.select(".tooltip");
            tooltip.transition().duration(500).style("opacity", 0);
            
            // Restore opacity
            d3.select(this).select("rect")
                .transition().duration(200)
                .attr("opacity", 0.8);
        });
        
    // Add legend
    const legendData = root.leaves().sort((a, b) => b.value - a.value);
    const legendItemHeight = 20;
    const legendWidth = 200;
    
    // Create legend group
    const legend = chartG.append("g")
        .attr("class", "legend")
        .attr("transform", `translate(${chartWidth + 20}, 0)`);
    
    // Add legend title
    legend.append("text")
        .attr("x", 0)
        .attr("y", -5)
        .text("Branchen")
        .attr("font-size", "12px")
        .attr("font-weight", "bold");
    
    // Create legend items
    const legendItems = legend.selectAll(".legend-item")
        .data(legendData)
        .enter()
        .append("g")
        .attr("class", "legend-item")
        .attr("transform", (d, i) => `translate(0, ${i * legendItemHeight + 15})`);
    
    // Add color rectangles
    legendItems.append("rect")
        .attr("width", 12)
        .attr("height", 12)
        .attr("fill", d => color(d.data.name));
    
    // Add text labels
    legendItems.append("text")
        .attr("x", 20)
        .attr("y", 10)
        .text(d => `${d.data.name} (${d.value})`)
        .attr("font-size", "10px");
    
//     // Source citation
//     chartG.append("text")
//         .attr("class", "source-citation")
//         .attr("x", 0)
//         .attr("y", chartHeight + margin.bottom - 5)
//         .attr("text-anchor", "start")
//         .attr("font-size", "10px")
//         .attr("fill", "#666")
//         .text("Quelle: Branchenstellendaten 2025");
}

// Add new function to handle highlighting
function highlightTreemapIndustries(svgContainer, highlightMode) {
    if (!treemapData) return;
    
    const industries = treemapData[0];
    
    // Convert to array for sorting
    const industriesArray = Object.entries(industries).map(([name, count]) => ({name, count}));
    
    // Sort by count (descending)
    industriesArray.sort((a, b) => b.count - a.count);
    
    // Get names to highlight
    let highlightNames = [];
    
    if (highlightMode === 'top') {
        // Highlight top 2 industries
        highlightNames = industriesArray.slice(0, 2).map(item => item.name);
    } else if (highlightMode === 'bottom') {
        // Highlight bottom 3 industries
        highlightNames = industriesArray.slice(-3).map(item => item.name);
    }
    
    // Apply highlight effect
    svgContainer.selectAll(".treemap-cell")
        .each(function(d) {
            if (!d || !d.data) return; // Skip if data is undefined
            
            const cell = d3.select(this);
            const isHighlighted = highlightNames.includes(d.data.name);
            
            // Highlight rectangle
            cell.select("rect")
                .transition()
                .duration(800)
                .attr("opacity", isHighlighted ? 1 : 0.3);
                
            // Highlight text labels
            cell.selectAll("text")
                .transition()
                .duration(800)
                .attr("opacity", isHighlighted ? 1 : 0.3);
        });
        
    // Highlight legend items
    svgContainer.selectAll(".legend-item")
        .each(function(d) {
            if (!d || !d.data) return; // Skip if data is undefined
            
            const isHighlighted = highlightNames.includes(d.data.name);
            d3.select(this)
                .transition()
                .duration(800)
                .attr("opacity", isHighlighted ? 1 : 0.3);
        });
}

// Add function to reset all highlighting (for initial view)
function resetTreemapHighlighting(svgContainer) {
    svgContainer.selectAll(".treemap-cell rect")
        .transition()
        .duration(800)
        .attr("opacity", 0.8);
        
    svgContainer.selectAll(".treemap-cell text")
        .transition()
        .duration(800)
        .attr("opacity", 1);
        
    svgContainer.selectAll(".legend-item")
        .transition()
        .duration(800)
        .attr("opacity", 1);
}
