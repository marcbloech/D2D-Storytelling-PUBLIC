// Charts/skillChangeChart.js

function drawSkillChangeChart(svgContainer, containerWidth, containerHeight, data, type) {
    clearSVG(svgContainer); // Use the global clearSVG function

    const margin = { top: 40, right: 30, bottom: 40, left: 180 }; // Increased top margin
    const width = containerWidth - margin.left - margin.right;
    const height = containerHeight - margin.top - margin.bottom;

    const chartG = svgContainer.append("g")
        .attr("transform", `translate(${margin.left},${margin.top})`);

    // --- Add Chart Title ---
    svgContainer.append("text")
        .attr("class", "chart-title")
        .attr("x", margin.left + width / 2) // Center horizontally within the chart area
        .attr("y", margin.top / 2 - 5) // Position within the top margin, slightly higher
        .attr("text-anchor", "middle")
        .style("font-size", "16px")
        .style("font-weight", "bold")
        .text(type === 'increasing' ? "Skills mit gestiegener Nachfrage auf Coursera" : "Skills mit gesunkener Nachfrage auf Coursera");

    // --- Add Chart Subtitle/Caption ---
    svgContainer.append("text")
        .attr("class", "chart-subtitle")
        .attr("x", margin.left + width / 2) // Center horizontally
        .attr("y", margin.top / 2 + 15) // Position below the main title
        .attr("text-anchor", "middle")
        .style("font-size", "8px") // Smaller font size
        .style("fill", "#666") // Grey color for less emphasis
        .text("Veränderung der Skill-Nennungen in Kurs-Beschreibungen (2021 vs. 2025)"); // Example subtitle

    // Sort data for consistent display (optional, but good practice)
    data.sort((a, b) => Math.abs(b.change) - Math.abs(a.change)); // Sort by absolute change magnitude

    // --- Scales ---
    const yScale = d3.scaleBand()
        .range([0, height])
        .domain(data.map(d => d.skill))
        .padding(0.1);

    let xScale;
    let xAxisFormat = d => d + "%"; // Format axis ticks

    if (type === 'increasing') {
        const maxChange = d3.max(data, d => d.change);
        xScale = d3.scaleLinear()
            .domain([0, maxChange])
            .range([0, width]);
    } else { // decreasing
        const minChange = d3.min(data, d => d.change);
        xScale = d3.scaleLinear()
            .domain([minChange, 0]) // Domain from negative min to 0
            .range([0, width]);    // Map minChange to left edge, 0 to right edge
        xAxisFormat = d => (d > 0 ? "+" : "") + d.toFixed(1) + "%"; // Keep negative sign for decreasing
    }


    // --- Axes ---
    chartG.append("g")
        .attr("class", "y-axis")
        .call(d3.axisLeft(yScale).tickSize(0)) // Use axisLeft for horizontal bars
        .select(".domain").remove(); // Remove the axis line

    const xAxis = chartG.append("g")
        .attr("class", "x-axis")
        .attr("transform", `translate(0,${height})`)
        .call(d3.axisBottom(xScale).ticks(5).tickFormat(xAxisFormat)); // Adjust tick count as needed

    // Add axis title (optional)
    xAxis.append("text")
        .attr("class", "axis-label")
        .attr("x", width / 2)
        .attr("y", margin.bottom - 5) // Position below the axis line
        .attr("fill", "currentColor")
        .style("text-anchor", "middle")
        .style("font-size", "10px")
        .text("Change in Proportion (2021 vs 2025)");


    // --- Bars ---
    const bars = chartG.selectAll(".bar") // Keep this general selector for enter/update
        .data(data)
        .enter()
        .append("rect")
        // Add both "bar" and the type-specific class
        .attr("class", `bar bar-${type}`) // Use template literal for dynamic class
        .attr("y", d => yScale(d.skill))
        .attr("height", yScale.bandwidth())
        .attr("fill", type === 'increasing' ? "steelblue" : "#d95f02") // Blue for increase, Orange for decrease
        // --- Initial state for transition ---
        .attr("x", type === 'increasing' ? xScale(0) : d => xScale(d.change))
        .attr("width", 0);

    // --- Transition ---
    bars.transition()
        .duration(800)
        .delay((d, i) => i * 50) // Stagger the animation
        .attr("width", d => type === 'increasing' ? xScale(d.change) - xScale(0) : xScale(0) - xScale(d.change)); // Calculate width correctly for both cases

     // --- Add Value Labels (Optional) ---
     chartG.selectAll(".label")
        .data(data)
        .enter()
        .append("text")
        .attr("class", "label")
        .attr("y", d => yScale(d.skill) + yScale.bandwidth() / 2)
        .attr("fill", "#333")
        .attr("dominant-baseline", "middle")
        .style("font-size", "10px")
        .style("opacity", 0) // Start hidden
        // --- Position labels ---
        .attr("x", d => {
            const barEnd = type === 'increasing' ? xScale(d.change) : xScale(d.change);
            const space = 5; // Space between bar and label
            // Position label outside the bar for increasing, inside (near axis) for decreasing
            return type === 'increasing' ? barEnd + space : barEnd + space; // Adjust position based on type if needed
        })
        .attr("text-anchor", type === 'increasing' ? "start" : "start") // Adjust anchor
        .text(d => d.change.toFixed(1) + "%") // Show formatted value
        .transition()
        .duration(800)
        .delay((d, i) => i * 50 + 200) // Delay labels slightly after bars
        .style("opacity", 1); // Fade in

}